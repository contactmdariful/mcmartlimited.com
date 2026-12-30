import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

/** MC Mart storefront: checkout OTP switch, floating Call button, floating WhatsApp button. */
const db = supabase as any;
const PAGES = [
  ['landing', 'ল্যান্ডিং পেজ'],
  ['checkout', 'চেকআউট'],
  ['thank_you', 'থ্যাংক ইউ পেজ'],
  ['all', 'পুরো ওয়েবসাইট'],
] as const;
const CALL = { enabled: false, number: '', label: 'Call Now', subtitle: '', position: 'bottom-right', showPages: ['all'] as string[], mobileOnly: false, desktopMode: 'floating' };

const read = async (key: string) => {
  const { data, error } = await db.from('site_settings').select('value').eq('key', key).maybeSingle();
  if (error) throw error;
  return data?.value ?? null;
};
const write = async (key: string, value: unknown) => {
  const { error } = await db.from('site_settings').upsert({ key, value }, { onConflict: 'key' });
  if (error) throw error;
};

const SiteButtonsSettings = () => {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [otp, setOtp] = useState(true);
  const [call, setCall] = useState(CALL);
  const [wa, setWa] = useState({ enabled: true, auto_open_delay: 0 });
  const [footer, setFooter] = useState<{ id?: string; whatsapp_number: string; whatsapp_message: string }>({ whatsapp_number: '', whatsapp_message: '' });

  useEffect(() => {
    (async () => {
      try {
        const [o, c, w, f] = await Promise.all([
          read('checkout_otp_config'),
          read('call_center_config'),
          read('whatsapp_widget_config'),
          db.from('footer_settings').select('id, whatsapp_number, whatsapp_message').limit(1).maybeSingle(),
        ]);
        if (f.error) throw f.error;
        setOtp(o?.checkout_otp_enabled ?? true);
        setCall({ ...CALL, ...(c ?? {}) });
        setWa((v) => ({ ...v, ...(w ?? {}) }));
        setFooter({ id: f.data?.id, whatsapp_number: f.data?.whatsapp_number ?? '', whatsapp_message: f.data?.whatsapp_message ?? '' });
        setReady(true);
      } catch (e: any) {
        toast.error(e?.message || 'সেটিংস লোড হয়নি');
      }
    })();
  }, []);

  const save = async () => {
    const number = call.number.replace(/[\s()-]/g, '');
    if (call.enabled && !/^\+?\d{3,15}$/.test(number)) return toast.error('সঠিক কল নম্বর দিন');
    setBusy(true);
    try {
      await write('checkout_otp_config', { checkout_otp_enabled: otp });
      await write('call_center_config', call);
      await write('whatsapp_widget_config', wa);
      const values = { whatsapp_number: footer.whatsapp_number.trim() || null, whatsapp_message: footer.whatsapp_message.trim() || null };
      const { error } = footer.id
        ? await db.from('footer_settings').update(values).eq('id', footer.id)
        : await db.from('footer_settings').insert(values);
      if (error) throw error;
      toast.success('সেভ হয়েছে');
    } catch (e: any) {
      toast.error(e?.message || 'সেভ হয়নি');
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <p className="text-sm text-muted-foreground">লোড হচ্ছে…</p>;

  const toggle = (label: string, checked: boolean, onChange: (v: boolean) => void) => (
    <div className="flex items-center justify-between rounded-lg border border-border p-4">
      <Label>{label}</Label>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
  const field = (label: string, value: string, onChange: (v: string) => void) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>চেকআউট OTP</CardTitle>
          <CardDescription>চালু থাকলে নতুন কাস্টমারকে অর্ডারের আগে SMS কোড দিয়ে নম্বর যাচাই করতে হয়।</CardDescription>
        </CardHeader>
        <CardContent>{toggle('OTP যাচাই চালু', otp, setOtp)}</CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Call বাটন</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {toggle('Call বাটন দেখাও', call.enabled, (enabled) => setCall({ ...call, enabled }))}
          {field('কল নম্বর', call.number, (number) => setCall({ ...call, number }))}
          {field('বাটনের লেখা', call.label, (label) => setCall({ ...call, label }))}
          {field('ছোট লেখা', call.subtitle, (subtitle) => setCall({ ...call, subtitle }))}
          {toggle('বাম পাশে দেখাও', call.position === 'bottom-left', (left) => setCall({ ...call, position: left ? 'bottom-left' : 'bottom-right' }))}
          {toggle('শুধু মোবাইলে', call.mobileOnly, (mobileOnly) => setCall({ ...call, mobileOnly }))}
          <div className="grid gap-2 sm:grid-cols-2">
            {PAGES.map(([id, label]) => (
              <label key={id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={call.showPages.includes(id)}
                  onCheckedChange={(v) => setCall({ ...call, showPages: v ? [...call.showPages, id] : call.showPages.filter((p) => p !== id) })}
                />
                {label}
              </label>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>WhatsApp বাটন</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {toggle('WhatsApp বাটন দেখাও', wa.enabled, (enabled) => setWa({ ...wa, enabled }))}
          {field('WhatsApp নম্বর (8801…)', footer.whatsapp_number, (whatsapp_number) => setFooter({ ...footer, whatsapp_number }))}
          {field('আগে থেকে লেখা মেসেজ', footer.whatsapp_message, (whatsapp_message) => setFooter({ ...footer, whatsapp_message }))}
          {field('নিজে নিজে খোলার দেরি (সেকেন্ড, 0 = না)', String(wa.auto_open_delay), (v) =>
            setWa({ ...wa, auto_open_delay: Math.min(600, Math.max(0, parseInt(v, 10) || 0)) }),
          )}
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button onClick={save} disabled={busy}>
          {busy ? 'সেভ হচ্ছে…' : 'সেভ করুন'}
        </Button>
      </div>
    </div>
  );
};

export default SiteButtonsSettings;
