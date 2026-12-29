import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

const CtaEditor = ({ productId, initial, allSections, onPreview }: Props) => {
  const [headline, setHeadline] = useState('আর দেরি কেন?');
  const [subHeadline, setSubHeadline] = useState('এখনই অর্ডার করুন, আজই পেয়ে যান!');
  const [buttonText, setButtonText] = useState('অর্ডার করুন');
  const [isActive, setIsActive] = useState(true);
  const upsert = useUpsertLandingSection();

  useEffect(() => {
    setHeadline(initial?.content?.headline || 'আর দেরি কেন?');
    setSubHeadline(initial?.content?.sub_headline || 'এখনই অর্ডার করুন, আজই পেয়ে যান!');
    setButtonText(initial?.content?.button_text || 'অর্ডার করুন');
    setIsActive(initial?.is_active ?? true);
  }, [initial]);

  const buildSection = (): PreviewSection => ({
    section_type: 'cta',
    title: null,
    content: { headline, sub_headline: subHeadline, button_text: buttonText },
    is_active: isActive,
    sort_order: initial?.sort_order ?? 99,
  });

  const handlePreview = () => {
    const others = allSections.filter((s) => s.section_type !== 'cta');
    setPreviewSections(productId, [...others, buildSection()]);
    onPreview();
  };

  const handleSave = () => {
    upsert.mutate({
      productId,
      sectionType: 'cta',
      title: null,
      content: { headline, sub_headline: subHeadline, button_text: buttonText },
      sortOrder: initial?.sort_order ?? 99,
      isActive,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Final CTA Section</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="cta-active" className="text-xs text-muted-foreground">Active</Label>
          <Switch id="cta-active" checked={isActive} onCheckedChange={setIsActive} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="cta-headline">Headline</Label>
          <Input id="cta-headline" value={headline} onChange={(e) => setHeadline(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cta-sub">Sub-headline</Label>
          <Input id="cta-sub" value={subHeadline} onChange={(e) => setSubHeadline(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cta-btn">Button Text</Label>
          <Input id="cta-btn" value={buttonText} onChange={(e) => setButtonText(e.target.value)} />
          <p className="text-xs text-muted-foreground">The product price is automatically appended (e.g. "অর্ডার করুন — ৳499").</p>
        </div>

        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={handlePreview}>
            <Eye className="h-4 w-4 mr-1.5" /> Preview
          </Button>
          <Button size="sm" onClick={handleSave} disabled={upsert.isPending}>
            {upsert.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
            Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default CtaEditor;
