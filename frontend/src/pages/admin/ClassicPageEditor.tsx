import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase as typed } from '@/integrations/supabase/client';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, RefreshCw, ExternalLink, Loader2 } from 'lucide-react';
import HeroEditor from '@/components/admin/landing/HeroEditor';
import BenefitsEditor from '@/components/admin/landing/BenefitsEditor';
import FaqEditor from '@/components/admin/landing/FaqEditor';
import CtaEditor from '@/components/admin/landing/CtaEditor';
import SplitOfferEditor from '@/components/admin/landing/SplitOfferEditor';
import { usesSplitOfferDesign } from '@/lib/splitOfferContent';
import { clearPreviewSections, PREVIEW_RELOAD_MESSAGE, type PreviewSection } from '@/lib/landingPreview';

// the old pages' columns are not in the generated types
const supabase = typed as any;

type SectionRow = {
  section_type: string;
  title: string | null;
  content: Record<string, any>;
  is_active: boolean;
  sort_order: number;
};

const ClassicPageEditor = () => {
  const { productId } = useParams<{ productId: string }>();
  const queryClient = useQueryClient();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeKey, setIframeKey] = useState(0);
  const [tab, setTab] = useState('hero');

  const { data: product } = useQuery({
    queryKey: ['landing-editor-product', productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, name_en, slug, is_landing_product')
        .eq('id', productId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!productId,
  });

  const { data: sections = [], isLoading } = useQuery({
    queryKey: ['landing-sections-admin', productId],
    queryFn: async (): Promise<SectionRow[]> => {
      const { data, error } = await supabase
        .from('landing_page_sections')
        .select('section_type, title, content, is_active, sort_order')
        .eq('product_id', productId!)
        .order('sort_order');
      if (error) throw error;
      return (data || []) as SectionRow[];
    },
    enabled: !!productId,
  });

  const sectionsByType = useMemo(() => {
    const map: Record<string, SectionRow> = {};
    sections.forEach((s) => { map[s.section_type] = s; });
    return map;
  }, [sections]);

  const allPreviewSections: PreviewSection[] = useMemo(
    () => sections.map((s) => ({ ...s })),
    [sections]
  );

  // Reload iframe whenever sections change (after a save)
  useEffect(() => {
    setIframeKey((k) => k + 1);
  }, [sections]);

  // Clear staged preview when leaving
  useEffect(() => {
    return () => {
      if (productId) clearPreviewSections(productId);
    };
  }, [productId]);

  const reloadPreview = () => {
    // Re-mount iframe so it reads updated sessionStorage
    setIframeKey((k) => k + 1);
    queryClient.invalidateQueries({ queryKey: ['landing-sections', productId] });
    // Best-effort postMessage in case the iframe is reused
    iframeRef.current?.contentWindow?.postMessage(PREVIEW_RELOAD_MESSAGE, window.location.origin);
  };

  if (!productId) {
    return <AdminLayout><div className="p-6">Missing product id</div></AdminLayout>;
  }

  if (isLoading || !product) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  if (!product.is_landing_product) {
    return (
      <AdminLayout>
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-muted-foreground">This product is not enabled as a landing page.</p>
            <Link to="/admin/classic-pages">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Landing Pages
              </Button>
            </Link>
          </CardContent>
        </Card>
      </AdminLayout>
    );
  }

  // Products on the 2-column design have ONE page; its editor replaces the
  // classic Hero/Benefits/FAQ/CTA tabs, which that page does not use.
  const isSplit = usesSplitOfferDesign(product.slug);
  const pageSlug = product.slug;
  const previewUrl = `/p/${pageSlug}?preview=1`;

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <div>
          <Link to="/admin/classic-pages">
            <Button variant="ghost" size="sm" className="-ml-2">
              <ArrowLeft className="h-4 w-4 mr-1.5" /> All landing pages
            </Button>
          </Link>
          <AdminPageHeader
            title={`Edit: ${product.name_en}`}
            description={
              isSplit
                ? 'Edit the page texts, images, colours and customer reviews. Click Preview to check, then Save.'
                : 'Update hero, benefits, FAQ and final CTA. Use Preview to test before saving.'
            }
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={reloadPreview}>
            <RefreshCw className="h-4 w-4 mr-1.5" /> Reload preview
          </Button>
          <a href={`/p/${pageSlug}`} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-4 w-4 mr-1.5" /> Open live page
            </Button>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Editor */}
        <div className="space-y-4">
          {isSplit ? (
            <SplitOfferEditor
              productId={productId}
              pageSlug={pageSlug}
              initial={sectionsByType.split_offer}
              allSections={allPreviewSections}
              onPreview={reloadPreview}
            />
          ) : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="hero">Hero</TabsTrigger>
              <TabsTrigger value="benefits">Benefits</TabsTrigger>
              <TabsTrigger value="faq">FAQ</TabsTrigger>
              <TabsTrigger value="cta">CTA</TabsTrigger>
            </TabsList>

            <TabsContent value="hero" className="mt-3">
              <HeroEditor
                productId={productId}
                initial={sectionsByType.hero}
                allSections={allPreviewSections}
                onPreview={reloadPreview}
              />
            </TabsContent>
            <TabsContent value="benefits" className="mt-3">
              <BenefitsEditor
                productId={productId}
                initial={sectionsByType.benefits}
                allSections={allPreviewSections}
                onPreview={reloadPreview}
              />
            </TabsContent>
            <TabsContent value="faq" className="mt-3">
              <FaqEditor
                productId={productId}
                initial={sectionsByType.faq}
                allSections={allPreviewSections}
                onPreview={reloadPreview}
              />
            </TabsContent>
            <TabsContent value="cta" className="mt-3">
              <CtaEditor
                productId={productId}
                initial={sectionsByType.cta}
                allSections={allPreviewSections}
                onPreview={reloadPreview}
              />
            </TabsContent>
          </Tabs>
          )}
        </div>

        {/* Live preview */}
        <div className="lg:sticky lg:top-4 self-start h-[calc(100vh-8rem)] min-h-[600px]">
          <div className="h-full rounded-lg border border-border overflow-hidden bg-muted/30">
            <div className="bg-muted/50 border-b px-3 py-1.5 text-xs text-muted-foreground flex items-center justify-between">
              <span>Live preview</span>
              <code className="text-[10px]">/p/{pageSlug}</code>
            </div>
            <iframe
              key={iframeKey}
              ref={iframeRef}
              src={previewUrl}
              title="Landing page preview"
              className="w-full h-[calc(100%-28px)] bg-background"
            />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default ClassicPageEditor;
