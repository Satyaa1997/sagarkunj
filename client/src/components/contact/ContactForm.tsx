import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { INTERESTS } from '@/config/content';
import { track } from '@/services/analytics';
import { http, readError } from '@/services/api';
import { readUtm } from '@/utils/utm';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(100, 'Use up to 100 characters'),
  mobileNumber: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/, 'Enter a valid mobile number, for example +91 followed by 10 digits'),
  email: z.email('Enter a valid email address, for example name@example.com'),
  interestedIn: z.enum(INTERESTS, { error: 'Choose an option' }),
  message: z.string().trim().max(2000, 'Use up to 2000 characters'),
  consent: z.boolean().refine(Boolean, 'Please agree so that we can reply to you'),
  website: z.string(),
});
type Values = z.infer<typeof schema>;

function Field({ id, label, error, optional, children }: { id: string; label: string; error?: string; optional?: boolean; children: ReactNode }) {
  return <div className="field" data-invalid={Boolean(error)}><label htmlFor={id}>{label}{optional && <span> (optional)</span>}</label>{children}{error && <p className="field-error" id={`${id}-error`}>{error}</p>}</div>;
}

export function ContactForm({ button }: { button: string }) {
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { fullName: '', mobileNumber: '', email: '', message: '', website: '', consent: false },
  });
  const [done, setDone] = useState(''), [failure, setFailure] = useState(''), started = useRef(false);

  const submit = handleSubmit(async (values) => {
    setFailure('');
    try {
      const res = await http.post<{ data: { message: string } }>('/enquiries', { ...values, source: 'contact-page', ...readUtm() });
      setDone(res.data.data.message); reset();
      track('enquiry_submit_success', { interest: values.interestedIn });
    } catch (e) {
      const { message, fields } = readError(e);
      const known = fields.filter((f) => f.field in schema.shape);
      known.forEach((f, i) => setError(f.field as keyof Values, { message: f.message }, { shouldFocus: i === 0 }));
      setFailure(message);
    }
  });
  const a11y = (id: keyof Values) => ({ id, 'aria-invalid': Boolean(errors[id]), 'aria-describedby': errors[id] ? `${id}-error` : undefined });

  if (done) return <div className="form-done" role="status" tabIndex={-1} ref={(el) => { el?.focus(); }}><p>{done}</p><button type="button" className="btn btn-navy" onClick={() => setDone('')}><span>Send another enquiry</span></button></div>;
  return (
    <form onSubmit={submit} noValidate onFocus={() => { if (!started.current) { started.current = true; track('enquiry_start'); } }}>
      <Field id="fullName" label="Full Name" error={errors.fullName?.message}><input {...register('fullName')} {...a11y('fullName')} autoComplete="name" required /></Field>
      <div className="field-row">
        <Field id="mobileNumber" label="Mobile Number" error={errors.mobileNumber?.message}><input {...register('mobileNumber')} {...a11y('mobileNumber')} type="tel" inputMode="tel" autoComplete="tel" required /></Field>
        <Field id="email" label="Email Address" error={errors.email?.message}><input {...register('email')} {...a11y('email')} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required /></Field>
      </div>
      <Field id="interestedIn" label="Interested In" error={errors.interestedIn?.message}><select {...register('interestedIn')} {...a11y('interestedIn')} defaultValue="" required><option value="" disabled>Choose an option</option>{INTERESTS.map((i) => <option key={i}>{i}</option>)}</select></Field>
      <Field id="message" label="Message" optional error={errors.message?.message}><textarea {...register('message')} {...a11y('message')} rows={4} /></Field>
      <div className="trap" aria-hidden="true"><label htmlFor="website">Leave this empty</label><input id="website" {...register('website')} tabIndex={-1} autoComplete="off" /></div>
      <div className="field consent-field" data-invalid={Boolean(errors.consent)}>
        <input type="checkbox" {...register('consent')} {...a11y('consent')} required /><label htmlFor="consent">I agree that my details may be used to respond to this enquiry, as described in the <Link to="/privacy-policy">Privacy Policy</Link>.</label>
        {errors.consent && <p className="field-error" id="consent-error">{errors.consent.message}</p>}
      </div>
      <p className="form-error" role="alert">{failure}</p>
      <button type="submit" className="btn btn-navy" disabled={isSubmitting}><span>{isSubmitting ? 'Sending' : button}</span></button>
    </form>
  );
}
