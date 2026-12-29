import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Home, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { supabase as typed } from '@/integrations/supabase/client';

// the old pages' columns are not in the generated types
const supabase = typed as any;

/** The old MC Mart landing pages (/p/<slug>): same design, edited here. */
const ClassicPages = () => {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['classic-pages'],
    queryFn: async () => {
      const [products, home] = await Promise.all([
        supabase.from('products').select('id,name_en,slug,is_active').eq('is_landing_product', true).order('name_en'),
        supabase.from('site_settings').select('value').eq('key', 'homepage_product').maybeSingle(),
      ]);
      if (products.error) throw products.error;
      return {
        products: (products.data || []) as { id: string; name_en: string; slug: string; is_active: boolean }[],
        home: (home.data?.value as { homepage_product_id?: string } | null)?.homepage_product_id,
      };
    },
  });

  const setHome = async (id: string) => {
    const { error } = await supabase.from('site_settings')
      .upsert({ key: 'homepage_product', value: { homepage_product_id: id } }, { onConflict: 'key' });
    if (error) return toast.error(error.message);
    toast.success('হোম পেজ বদলানো হয়েছে');
    qc.invalidateQueries({ queryKey: ['classic-pages'] });
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        title="পুরোনো ডিজাইনের ল্যান্ডিং পেজ"
        description="নতুন বিল্ডারের কোনো পেজ হোম করা থাকলে সেটিই আগে দেখাবে।"
      />
      {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
        <div className="space-y-3">
          {data?.products.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium">{p.name_en}</p>
                  <p className="text-xs text-muted-foreground">/p/{p.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!p.is_active && <Badge variant="secondary">বন্ধ</Badge>}
                  {data.home === p.id
                    ? <Badge>হোম পেজ</Badge>
                    : p.is_active && <Button variant="ghost" size="sm" onClick={() => setHome(p.id)}><Home className="h-4 w-4 mr-1.5" />হোম করুন</Button>}
                  <Button asChild variant="outline" size="sm"><a href={`/p/${p.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4 mr-1.5" />দেখুন</a></Button>
                  <Button asChild size="sm"><Link to={`/admin/classic-pages/${p.id}`}><Pencil className="h-4 w-4 mr-1.5" />এডিট</Link></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};

export default ClassicPages;
