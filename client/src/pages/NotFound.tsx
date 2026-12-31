import { Seo } from '@/components/layout/Seo';
import { ButtonLink } from '@/components/ui';
import { PillarLines } from '@/components/ui/LineArt';
export default function NotFound() {
  return <section className="missing navy"><Seo title="Page not found | Sagar Kunj Infra Private Limited" description="This page does not exist." path="/404" noindex /><PillarLines /><div className="wrap"><h1 className="h-page">This page does not exist.</h1><p className="lead">The address may have changed, or the link may be incomplete.</p><ButtonLink to="/">Back to Home</ButtonLink></div></section>;
}
