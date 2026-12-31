export interface Settings {
  companyName: string; tagline: string; logoUrl: string; officeAddress: string; contactNumber: string; whatsappNumber: string;
  email: string; businessHours: string; mapEmbedUrl: string;
  socialLinks: Partial<Record<'instagram' | 'facebook' | 'linkedin' | 'youtube' | 'x', string>>;
  analyticsSettings: Partial<Record<'ga4Id' | 'gtmId' | 'metaPixelId', string>>;
}
export interface GalleryItem {
  _id: string; title: string; description: string; category: string; mediaType: 'image' | 'video'; mediaUrl: string; thumbnailUrl: string;
  altText: string; width?: number; height?: number; isConceptual: boolean; isFeatured: boolean; isPublished: boolean; displayOrder: number;
}
export interface PageContent { pageSlug: string; sections: Record<string, string>; seoTitle: string; seoDescription: string; ogImage: string }
export interface AdminPageContent extends PageContent { draft: Omit<PageContent, 'pageSlug'> | null; isPublished: boolean }
export const STATUSES = ['New', 'Contacted', 'Follow-up', 'Qualified', 'Converted', 'Closed'] as const;
export type Status = (typeof STATUSES)[number];
export interface Enquiry {
  _id: string; fullName: string; mobileNumber: string; email: string; interestedIn: string; message: string; source: string;
  utmSource?: string; utmMedium?: string; utmCampaign?: string; utmContent?: string; status: Status; internalNotes: string; createdAt: string;
}
export interface MediaItem {
  _id: string; fileName: string; mediaType: 'image' | 'video'; secureUrl: string; thumbnailUrl?: string; fileSize: number; altText: string; createdAt: string; usedIn: string[];
}
export interface Meta { page: number; limit: number; total: number; pages: number }
export interface AdminUser { id: string; name: string; email: string; role: 'admin' | 'editor' }
