import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Loader2, Save, Eye, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { useUpsertLandingSection } from '@/hooks/useLandingSectionMutation';
import { setPreviewSections, type PreviewSection } from '@/lib/landingPreview';

interface FaqItem {
  question: string;
  answer: string;
}

interface Props {
  productId: string;
  initial?: { title: string | null; content: Record<string, any>; is_active: boolean; sort_order: number };
  allSections: PreviewSection[];
  onPreview: () => void;
}

const FaqEditor = ({ productId, initial, allSections, onPreview }: Props) => {
  const [title, setTitle] = useState('সচরাচর জিজ্ঞাসা');
  const [items, setItems] = useState<FaqItem[]>([]);
  const [isActive, setIsActive] = useState(true);
  const upsert = useUpsertLandingSection();

  useEffect(() => {
    setTitle(initial?.title || 'সচরাচর জিজ্ঞাসা');
    const incoming = (initial?.content?.items as FaqItem[]) || [];
    setItems(incoming.length > 0 ? incoming : [{ question: '', answer: '' }]);
    setIsActive(initial?.is_active ?? true);
  }, [initial]);

  const update = (idx: number, patch: Partial<FaqItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };
  const add = () => setItems((p) => [...p, { question: '', answer: '' }]);
  const remove = (idx: number) => setItems((p) => p.filter((_, i) => i !== idx));
  const move = (idx: number, dir: -1 | 1) => {
    setItems((p) => {
      const next = [...p];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return p;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  };

  const buildSection = (): PreviewSection => ({
    section_type: 'faq',
    title,
    content: { items },
    is_active: isActive,
    sort_order: initial?.sort_order ?? 3,
  });

  const handlePreview = () => {
    const others = allSections.filter((s) => s.section_type !== 'faq');
    setPreviewSections(productId, [...others, buildSection()]);
    onPreview();
  };

  const handleSave = () => {
    upsert.mutate({
      productId,
      sectionType: 'faq',
      title,
      content: { items: items.filter((i) => i.question.trim()) },
      sortOrder: initial?.sort_order ?? 3,
      isActive,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">FAQ Section</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="faq-active" className="text-xs text-muted-foreground">Active</Label>
          <Switch id="faq-active" checked={isActive} onCheckedChange={setIsActive} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="faq-title">Section Title</Label>
          <Input id="faq-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="border border-border/60 rounded-lg p-3 space-y-2 bg-muted/30">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Q{idx + 1}</span>
                <div className="ml-auto flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => move(idx, -1)} disabled={idx === 0}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => move(idx, 1)} disabled={idx === items.length - 1}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove(idx)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <Input placeholder="Question" value={item.question} onChange={(e) => update(idx, { question: e.target.value })} />
              <Textarea placeholder="Answer" rows={3} value={item.answer} onChange={(e) => update(idx, { answer: e.target.value })} />
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={add}>
            <Plus className="h-4 w-4 mr-1.5" /> Add Question
          </Button>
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

export default FaqEditor;
