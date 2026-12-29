import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { ArrowDown, ArrowUp, Eye, EyeOff, ImageIcon, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import { useUpsertLandingSection } from '@/hooks/useLandingSectionMutation';
import { setPreviewSections, type PreviewSection } from '@/lib/landingPreview';
import {
  resolveSplitOfferContent,
  SPLIT_OFFER_DEFAULTS,
  SPLIT_OFFER_SECTION,
  type SplitOfferContent,
  type SplitOfferReview,
} from '@/lib/splitOfferContent';

interface Props {
  productId: string;
  pageSlug: string;
  initial?: { title: string | null; content: Record<string, unknown>; is_active: boolean; sort_order: number };
  allSections: PreviewSection[];
  onPreview: () => void;
}

type TextKey = {
  [K in keyof SplitOfferContent]: SplitOfferContent[K] extends string ? K : never;
}[keyof SplitOfferContent];

const EMPTY_REVIEW: SplitOfferReview = { name: '', location: '', text: '', rating: 5, photo_url: '', is_active: true };

const SplitOfferEditor = ({ productId, pageSlug, initial, allSections, onPreview }: Props) => {
  const [c, setC] = useState<SplitOfferContent>(SPLIT_OFFER_DEFAULTS);
  // Raw review rows (incl. half-filled ones) — only complete rows are saved.
  const [reviews, setReviews] = useState<SplitOfferReview[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [picker, setPicker] = useState<null | { set: (url: string) => void }>(null);
  const upsert = useUpsertLandingSection();

  useEffect(() => {
    const resolved = resolveSplitOfferContent(initial?.content);
    setC(resolved);
    setReviews(resolved.reviews);
    setIsActive(initial?.is_active ?? true);
  }, [initial]);

  const set = (key: TextKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setC((prev) => ({ ...prev, [key]: e.target.value }));

  const content = (): SplitOfferContent => resolveSplitOfferContent({ ...c, reviews });

  const buildSection = (): PreviewSection => ({
    section_type: SPLIT_OFFER_SECTION,
    title: null,
    content: content() as unknown as Record<string, unknown>,
    is_active: isActive,
    sort_order: initial?.sort_order ?? 100,
  });

  const handlePreview = () => {
    const others = allSections.filter((s) => s.section_type !== SPLIT_OFFER_SECTION);
    setPreviewSections(productId, [...others, buildSection()]);
    onPreview();
  };

  // A review needs a name and text to appear on the page. Instead of silently
  // dropping half-filled rows on Save, point the admin at them.
  const incomplete = reviews
    .map((r, i) => ({ i, missing: [!r.name.trim() && 'name', !r.text.trim() && 'review text'].filter(Boolean) }))
    .filter((r) => r.missing.length > 0);
  const visibleCount = reviews.filter((r) => r.is_active && r.name.trim() && r.text.trim()).length;
  const reviewStatus = !c.reviews_enabled
    ? 'Reviews section is switched off — it will not show on the page.'
    : visibleCount === 0
      ? 'No visible reviews yet — the section stays hidden until you add one.'
      : `${visibleCount} review${visibleCount > 1 ? 's' : ''} will show on the page.`;

  const handleSave = () => {
    if (incomplete.length) {
      toast.error(
        `Review ${incomplete.map((r) => r.i + 1).join(', ')}: fill in ${incomplete[0].missing.join(' and ')} or delete it, then Save.`
      );
      return;
    }
    if (reviews.length > 12) {
      toast.error('Up to 12 reviews can be saved.');
      return;
    }
    upsert.mutate({
      productId,
      sectionType: SPLIT_OFFER_SECTION,
      title: null,
      content: content() as unknown as Record<string, unknown>,
      sortOrder: initial?.sort_order ?? 100,
      isActive,
    });
  };

  const field = (key: TextKey, label: string, opts: { area?: boolean; hint?: string; placeholder?: string } = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`so-${key}`}>{label}</Label>
      {opts.area ? (
        <Textarea id={`so-${key}`} rows={2} value={c[key]} onChange={set(key)} placeholder={opts.placeholder} />
      ) : (
        <Input id={`so-${key}`} value={c[key]} onChange={set(key)} placeholder={opts.placeholder} />
      )}
      {opts.hint && <p className="text-xs text-muted-foreground">{opts.hint}</p>}
    </div>
  );

  const imageField = (label: string, value: string, onChange: (url: string) => void, hint?: string) => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex items-center gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-muted flex items-center justify-center">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-muted-foreground" />}
        </div>
        <div className="flex-1 space-y-2">
          <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://…" />
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setPicker({ set: onChange })}>
              <ImageIcon className="h-4 w-4 mr-1.5" /> Choose / upload
            </Button>
            {value && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange('')}>
                <X className="h-4 w-4 mr-1.5" /> Remove
              </Button>
            )}
          </div>
        </div>
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  const updateReview = (i: number, patch: Partial<SplitOfferReview>) =>
    setReviews((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const moveReview = (i: number, dir: -1 | 1) =>
    setReviews((rs) => {
      const j = i + dir;
      if (j < 0 || j >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">Landing page content</CardTitle>
            <CardDescription>
              Live at <code>/p/{pageSlug}</code>. Price, regular price and free delivery come from the product —{' '}
              <Link to="/admin/products" className="underline">edit them in Products</Link>.{' '}
              Customer reviews are further down this page.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="so-active" className="text-xs text-muted-foreground">Use saved content</Label>
            <Switch id="so-active" checked={isActive} onCheckedChange={setIsActive} />
          </div>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePreview}>
            <Eye className="h-4 w-4 mr-1.5" /> Preview
          </Button>
          <Button size="sm" onClick={handleSave} disabled={upsert.isPending}>
            {upsert.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
            Save
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Brand</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {field('brand_name', 'Brand name', { hint: 'Empty = site name from Settings.' })}
          {field('hotline', 'Hotline number', { hint: 'Header button + footer. Empty = Call Center number from Settings.' })}
          {imageField('Logo', c.logo_url, (url) => setC((p) => ({ ...p, logo_url: url })), 'Optional. Without a logo the brand name is shown with an “MC” badge.')}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Hero (left side)</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {imageField('Hero image', c.hero_image_url, (url) => setC((p) => ({ ...p, hero_image_url: url })), 'Transparent PNG/WebP works best (about 492 × 625). Empty = built-in doctor photo.')}
          <div className="grid sm:grid-cols-2 gap-4">
            {field('headline_top', 'Headline — yellow pill')}
            {field('headline_bottom', 'Headline — big green line')}
            {field('product_title', 'Product name (big)')}
            {field('product_subtitle', 'Product name (green pill)')}
            {field('tagline', 'Tagline (light-green pill)')}
            {field('tagline_highlight', 'Tagline — extra words (optional)')}
            {field('offer_badge', 'Offer tag (last word shows in yellow)')}
            {field('mobile_cta_text', 'Mobile button text', { hint: 'Shown on phones only; scrolls to the order form.' })}
            {field('regular_price_label', 'Regular price label')}
            {field('offer_price_label', 'Offer price label')}
            {field('delivery_text', 'Delivery banner — main text', { hint: 'Banner shows only when the product has free shipping.' })}
            {field('delivery_highlight', 'Delivery banner — highlighted words')}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">Customer reviews</CardTitle>
            <CardDescription>Add only real customer feedback. The section is hidden while the list is empty.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="so-rev-on" className="text-xs text-muted-foreground">Show</Label>
            <Switch id="so-rev-on" checked={c.reviews_enabled} onCheckedChange={(v) => setC((p) => ({ ...p, reviews_enabled: v }))} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className={`rounded-md px-3 py-2 text-xs ${visibleCount > 0 && c.reviews_enabled ? 'bg-emerald-50 text-emerald-800' : 'bg-muted text-muted-foreground'}`}>
            {reviewStatus}
          </p>
          {field('reviews_title', 'Section title')}
          {reviews.map((r, i) => {
            const bad = incomplete.find((x) => x.i === i);
            return (
            <div key={i} className={`rounded-lg border p-3 space-y-3 ${bad ? 'border-destructive/60' : ''}`}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Review {i + 1}{!r.is_active && <span className="ml-2 text-xs text-muted-foreground">(hidden)</span>}</span>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateReview(i, { is_active: !r.is_active })} aria-label={r.is_active ? 'Hide on page' : 'Show on page'} title={r.is_active ? 'Hide on page' : 'Show on page'}>{r.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Button>
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveReview(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => moveReview(i, 1)} disabled={i === reviews.length - 1} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setReviews((rs) => rs.filter((_, idx) => idx !== i))} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Name</Label>
                  <Input value={r.name} maxLength={60} onChange={(e) => updateReview(i, { name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Location</Label>
                  <Input value={r.location} maxLength={60} onChange={(e) => updateReview(i, { location: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Rating</Label>
                  <select
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={r.rating}
                    onChange={(e) => updateReview(i, { rating: Number(e.target.value) })}
                  >
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Review text</Label>
                <Textarea rows={2} maxLength={300} value={r.text} onChange={(e) => updateReview(i, { text: e.target.value })} />
                <p className="text-right text-[11px] text-muted-foreground">{r.text.length}/300</p>
              </div>
              {imageField('Photo (optional)', r.photo_url, (url) => updateReview(i, { photo_url: url }), 'Use only with the customer’s permission. Empty = first letter of the name.')}
              {bad && <p className="text-xs text-destructive">Needs {bad.missing.join(' and ')} before it can be saved.</p>}
            </div>
            );
          })}
          <Button type="button" variant="outline" size="sm" onClick={() => setReviews((rs) => [...rs, { ...EMPTY_REVIEW }])} disabled={reviews.length >= 12}>
            <Plus className="h-4 w-4 mr-1.5" /> Add review
          </Button>
          <p className="text-xs text-muted-foreground">Up to 12 reviews. After adding or editing, click Save at the top or bottom.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Order form (right side)</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {field('form_title_top', 'Form title — white line')}
            {field('form_title_bottom', 'Form title — yellow line')}
            {field('name_placeholder', 'Name field placeholder')}
            {field('phone_placeholder', 'Phone field placeholder')}
            {field('address_placeholder', 'Address field placeholder')}
            {field('address_hint', 'Address second line')}
            {field('subtotal_label', 'Summary — total label')}
            {field('delivery_label', 'Summary — delivery label')}
            {field('free_label', 'Free delivery text')}
            {field('submit_text', 'Order button text')}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Theme colours</CardTitle></CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          {([
            ['theme_primary', 'Main green (buttons, pills)'],
            ['theme_deep', 'Dark green (headings, form header)'],
            ['theme_accent', 'Yellow accent'],
            ['theme_pale', 'Pale background'],
          ] as const).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`so-${key}`}>{label}</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={label}
                  className="h-10 w-12 cursor-pointer rounded border bg-background p-1"
                  value={/^#[0-9a-f]{6}$/i.test(c[key]) ? c[key] : SPLIT_OFFER_DEFAULTS[key]}
                  onChange={(e) => setC((p) => ({ ...p, [key]: e.target.value }))}
                />
                <Input id={`so-${key}`} value={c[key]} onChange={set(key)} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">SEO / link preview</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {field('seo_title', 'Page title', { hint: 'Empty = product name and brand.' })}
          {field('seo_description', 'Description', { area: true, hint: 'Empty = built from the headline and price.' })}
        </CardContent>
      </Card>

      <div className="flex gap-2 pb-6">
        <Button variant="outline" size="sm" onClick={handlePreview}>
          <Eye className="h-4 w-4 mr-1.5" /> Preview
        </Button>
        <Button size="sm" onClick={handleSave} disabled={upsert.isPending}>
          {upsert.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
          Save
        </Button>
      </div>

      <MediaLibraryModal
        open={!!picker}
        onOpenChange={(o) => { if (!o) setPicker(null); }}
        defaultBucket="product-images"
        onSelect={(urls) => {
          if (urls[0]) picker?.set(urls[0]);
          setPicker(null);
        }}
      />
    </div>
  );
};

export default SplitOfferEditor;
