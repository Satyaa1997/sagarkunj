import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose';

export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Follow-up', 'Qualified', 'Converted', 'Closed'] as const;
export const INTERESTS = ['Residential Property', 'Commercial Property', 'Investment Opportunities', 'General Enquiry'] as const;
export const GALLERY_CATEGORIES = ['Architecture', 'Master Planning', 'Landscapes', '3D Visuals', 'Videos'] as const;
export const PAGES = ['home', 'about', 'gallery', 'contact'] as const;
export const ROLES = ['admin', 'editor'] as const;

const adminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'admin' },
    isActive: { type: Boolean, default: true },
    /** Raised on logout, so every token issued before it stops working. */
    tokenVersion: { type: Number, default: 0 },
    lastLogin: Date,
  },
  { timestamps: true },
);

const enquirySchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    mobileNumber: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
    interestedIn: { type: String, enum: INTERESTS, required: true },
    message: { type: String, trim: true, maxlength: 2000, default: '' },
    consent: { type: Boolean, required: true },
    source: { type: String, default: 'website', maxlength: 100 },
    utmSource: String,
    utmMedium: String,
    utmCampaign: String,
    utmContent: String,
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'New' },
    internalNotes: { type: String, default: '', maxlength: 5000 },
  },
  { timestamps: true },
);
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ createdAt: -1 });

const mediaSchema = new Schema(
  {
    fileName: { type: String, required: true },
    mediaType: { type: String, enum: ['image', 'video'], required: true },
    secureUrl: { type: String, required: true, unique: true },
    thumbnailUrl: String,
    providerAssetId: { type: String, required: true },
    fileSize: { type: Number, required: true },
    altText: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
mediaSchema.index({ mediaType: 1, createdAt: -1 });

const gallerySchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 600, default: '' },
    category: { type: String, enum: GALLERY_CATEGORIES, required: true },
    mediaType: { type: String, enum: ['image', 'video'], required: true },
    mediaUrl: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    /** Set when the file came from the media library. */
    media: { type: Schema.Types.ObjectId, ref: 'Media' },
    altText: { type: String, required: true, trim: true, maxlength: 240 },
    width: Number,
    height: Number,
    isConceptual: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);
gallerySchema.index({ isPublished: 1, category: 1, displayOrder: 1 });

const pageContentSchema = new Schema(
  {
    pageSlug: { type: String, enum: PAGES, required: true, unique: true },
    /** Published text, keyed like "hero.heading". Missing keys use the site's built-in copy. */
    sections: { type: Schema.Types.Mixed, default: {} },
    draft: { type: Schema.Types.Mixed, default: null },
    seoTitle: { type: String, default: '', maxlength: 120 },
    seoDescription: { type: String, default: '', maxlength: 320 },
    ogImage: { type: String, default: '' },
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true, minimize: false },
);

const settingsSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true },
    companyName: { type: String, default: 'Sagar Kunj Infra Private Limited' },
    tagline: { type: String, default: 'Beyond Spaces. Towards Tomorrow.' },
    logoUrl: { type: String, default: '' },
    officeAddress: { type: String, default: '' },
    contactNumber: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    email: { type: String, default: '' },
    businessHours: { type: String, default: '' },
    mapEmbedUrl: { type: String, default: '' },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
      x: { type: String, default: '' },
    },
    analyticsSettings: {
      ga4Id: { type: String, default: '' },
      gtmId: { type: String, default: '' },
      metaPixelId: { type: String, default: '' },
    },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

export const Admin = mongoose.model('Admin', adminSchema, 'admins');
export const Enquiry = mongoose.model('Enquiry', enquirySchema, 'enquiries');
export const Media = mongoose.model('Media', mediaSchema, 'media');
export const Gallery = mongoose.model('Gallery', gallerySchema, 'gallery');
export const PageContent = mongoose.model('PageContent', pageContentSchema, 'pagecontents');
export const WebsiteSettings = mongoose.model('WebsiteSettings', settingsSchema, 'websitesettings');

export type AdminDoc = HydratedDocument<InferSchemaType<typeof adminSchema>>;
export type EnquiryDoc = HydratedDocument<InferSchemaType<typeof enquirySchema>>;
