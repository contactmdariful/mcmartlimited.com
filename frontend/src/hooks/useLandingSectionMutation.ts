import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase as typed } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// the old pages' columns are not in the generated types
const supabase = typed as any;

interface UpsertArgs {
  productId: string;
  sectionType: string;
  title: string | null;
  content: Record<string, any>;
  sortOrder: number;
  isActive: boolean;
}

/**
 * Save a landing page section (one row per product + section_type).
 *
 * The live table only has a PARTIAL unique index on (product_id, section_type)
 * (`WHERE product_id IS NOT NULL`), which Postgres cannot use for
 * `upsert ... onConflict`, so a plain upsert failed every save. Instead we look
 * the row up and update it by id, or insert it when it does not exist yet.
 * The unique index still blocks duplicates; if two saves race on insert we
 * fall back to updating the row the other one created.
 */
export const saveLandingSection = async ({ productId, sectionType, title, content, sortOrder, isActive }: UpsertArgs) => {
  const fields = { title, content: content as any, sort_order: sortOrder, is_active: isActive };

  const updateExisting = async (): Promise<boolean> => {
    const { data: existing, error: findErr } = await supabase
      .from('landing_page_sections')
      .select('id')
      .eq('product_id', productId)
      .eq('section_type', sectionType)
      .limit(1)
      .maybeSingle();
    if (findErr) throw findErr;
    if (!existing) return false;
    const { data: updated, error } = await supabase
      .from('landing_page_sections')
      .update(fields as any)
      .eq('id', existing.id)
      .select('id');
    if (error) throw error;
    if (!updated?.length) throw new Error('Save was not applied — your account may not have landing page permission.');
    return true;
  };

  if (await updateExisting()) return;

  const { error } = await supabase
    .from('landing_page_sections')
    .insert({ product_id: productId, section_type: sectionType, ...fields } as any);
  if (!error) return;
  // 23505 = another save created the row first → update that one instead.
  if ((error as { code?: string }).code === '23505' && (await updateExisting())) return;
  throw error;
};

export const useUpsertLandingSection = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveLandingSection,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['landing-sections', variables.productId] });
      queryClient.invalidateQueries({ queryKey: ['landing-sections-admin', variables.productId] });
      toast.success('Section saved');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to save section');
    },
  });
};
