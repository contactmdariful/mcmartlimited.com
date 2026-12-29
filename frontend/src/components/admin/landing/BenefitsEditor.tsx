import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, Eye, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { useUpsertLandingSection } from '@/hooks/useLandingSectionMutation';
import { setPreviewSections, type PreviewSection } from '@/lib/landingPreview';

interface BenefitItem {
  icon: string;
  title: string;
  description: string;
}

interface Props {
  productId: string;
  initial?: { title: string | null; content: Record<string, any>; is_active: boolean; sort_order: number };
  allSections: PreviewSection[];
  onPreview: () => void;
}

const ICONS = [
  { value: 'leaf', label: '🌿 Leaf' },
  { value: 'truck', label: '🚚 Truck' },
  { value: 'shield', label: '🛡️ Shield' },
  { value: 'star', label: '⭐ Star' },
  { value: 'heart', label: '❤️ Heart' },
  { value: 'check', label: '✓ Check' },
];

const BenefitsEditor = ({ productId, initial, allSections, onPreview }: Props) => {
  const [title, setTitle] = useState('কেন বেছে নিবেন?');
  const [items, setItems] = useState<BenefitItem[]>([]);
  const [isActive, setIsActive] = useState(true);
  const upsert = useUpsertLandingSection();

  useEffect(() => {
    setTitle(initial?.title || 'কেন বেছে নিবেন?');
    const incoming = (initial?.content?.items as BenefitItem[]) || [];
    setItems(
      incoming.length > 0
        ? incoming
        : [{ icon: 'leaf', title: '100% প্রাকৃতিক', description: 'কোনো ক্ষতিকর কেমিক্যাল নেই' }]
    );
    setIsActive(initial?.is_active ?? true);
  }, [initial]);

  const update = (idx: number, patch: Partial<BenefitItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };
  const add = () => setItems((p) => [...p, { icon: 'check', title: '', description: '' }]);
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
    section_type: 'benefits',
    title,
    content: { items },
    is_active: isActive,
    sort_order: initial?.sort_order ?? 1,
  });

  const handlePreview = () => {
    const others = allSections.filter((s) => s.section_type !== 'benefits');
    setPreviewSections(productId, [...others, buildSection()]);
    onPreview();
  };

  const handleSave = () => {
    upsert.mutate({
      productId,
      sectionType: 'benefits',
      title,
      content: { items },
      sortOrder: initial?.sort_order ?? 1,
      isActive,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base">Benefits Section</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="benefits-active" className="text-xs text-muted-foreground">Active</Label>
          <Switch id="benefits-active" checked={isActive} onCheckedChange={setIsActive} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="benefits-title">Section Title</Label>
          <Input id="benefits-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="border border-border/60 rounded-lg p-3 space-y-2 bg-muted/30">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">#{idx + 1}</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Select value={item.icon} onValueChange={(v) => update(idx, { icon: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ICONS.map((i) => <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input placeholder="Title" value={item.title} onChange={(e) => update(idx, { title: e.target.value })} />
                <Input placeholder="Description" value={item.description} onChange={(e) => update(idx, { description: e.target.value })} />
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={add}>
            <Plus className="h-4 w-4 mr-1.5" /> Add Benefit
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

export default BenefitsEditor;
