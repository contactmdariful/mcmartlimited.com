import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Loader2, Save, Eye } from 'lucide-react';
import { useUpsertLandingSection } from '@/hooks/useLandingSectionMutation';
import { setPreviewSections, type PreviewSection } from '@/lib/landingPreview';

interface Props {
  productId: string;
  initial?: { title: string | null; content: Record<string, any>; is_active: boolean; sort_order: number };
  allSections: PreviewSection[];
  onPreview: () => void;
}

const HeroEditor = ({ productId, initial, allSections, onPreview }: Props) => {
  const [headline, setHeadline] = useState('');
  const [subHeadline, setSubHeadline] = useState('');
  const [ctaText, setCtaText] = useState('অর্ডার করুন');
  const [isActive, setIsActive] = useState(true);
  const upsert = useUpsertLandingSection();

  useEffect(() => {
    setHeadline(initial?.content?.headline || '');
    setSubHeadline(initial?.content?.sub_headline || '');
    setCtaText(initial?.content?.cta_text || 'অর্ডার করুন');
    setIsActive(initial?.is_active ?? true);
  }, [initial]);

  const buildSection = (): PreviewSection => ({
    section_type: 'hero',
    title: null,
    content: { headline, sub_headline: subHeadline, cta_text: ctaText },
    is_active: isActive,
    sort_order: initial?.sort_order ?? 0,
  });

  const handlePreview = () => {
    const others = allSections.filter((s) => s.section_type !== 'hero');
    setPreviewSections(productId, [...others, buildSection()]);
    onPreview();
  };

  const handleSave = () => {
    upsert.mutate({
      productId,
      sectionType: 'hero',
      title: null,
      content: { headline, sub_headline: subHeadline, cta_text: ctaText },
      sortOrder: initial?.sort_order ?? 0,
      isActive,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Hero Section</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="hero-active" className="text-xs text-muted-foreground">Active</Label>
          <Switch id="hero-active" checked={isActive} onCheckedChange={setIsActive} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="hero-headline">Headline</Label>
          <Input
            id="hero-headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="Defaults to product name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-sub">Sub-headline (HTML allowed)</Label>
          <Textarea
            id="hero-sub"
            value={subHeadline}
            onChange={(e) => setSubHeadline(e.target.value)}
            rows={4}
            placeholder="A short pitch shown under the headline"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-cta">CTA Button Text</Label>
          <Input
            id="hero-cta"
            value={ctaText}
            onChange={(e) => setCtaText(e.target.value)}
            placeholder="অর্ডার করুন"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={handlePreview}>
            <Eye className="h-4 w-4 mr-1.5" /> Preview
          </Button>
          <Button size="sm" onClick={handleSave} disabled={upsert.isPending}>
            {upsert.isPending ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-1.5" />
            )}
            Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default HeroEditor;
