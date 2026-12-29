import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle, X, Send } from 'lucide-react';
import { useFooterSettings } from '@/hooks/useFooterSettings';
import { supabase } from '@/integrations/supabase/client';
import { getPublicSiteSetting } from '@/lib/publicSiteSettings';
import { toIntlDigits } from '@/lib/phone';
import { trackMetaEvent } from '@/lib/metaPixel';
import { getOrCreateSessionId } from '@/lib/visitorSession';
import { captureAttribution } from '@/lib/attribution';

interface WhatsAppFloatingButtonProps {
  phoneNumber?: string;
  defaultMsg?: string;
}

interface WidgetConfig {
  enabled: boolean;
  auto_open_delay: number;
}

const DEFAULT_WIDGET: WidgetConfig = { enabled: true, auto_open_delay: 0 };

const WhatsAppFloatingButton = ({ phoneNumber, defaultMsg }: WhatsAppFloatingButtonProps) => {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const { data: settings } = useFooterSettings();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const autoOpenedRef = useRef(false);

  const { data: widgetConfig } = useQuery({
    queryKey: ['whatsapp-widget-config'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const data = await getPublicSiteSetting('whatsapp_widget_config');
      return (data?.value as unknown as WidgetConfig | null) ?? null;
    },
  });

  const cfg = widgetConfig ?? DEFAULT_WIDGET;

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Auto-open popup after configured delay (seconds). 0 = disabled.
  useEffect(() => {
    if (!cfg.enabled || cfg.auto_open_delay <= 0 || autoOpenedRef.current) return;
    const timer = setTimeout(() => {
      autoOpenedRef.current = true;
      setOpen(true);
    }, cfg.auto_open_delay * 1000);
    return () => clearTimeout(timer);
  }, [cfg.enabled, cfg.auto_open_delay]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      // Play notification sound
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.25);
      } catch {}
    }
  }, [open]);

  const phone = toIntlDigits(phoneNumber || settings?.whatsapp_number || '');
  const defaultMessage = defaultMsg || settings?.whatsapp_message || 'Hi, I need help!';

  if (!show || !phone || !cfg.enabled) return null;

  const fireWhatsAppContact = (location: 'whatsapp_floating_send' | 'whatsapp_floating_button') => {
    try {
      const session_id = getOrCreateSessionId();
      const eventId = `contact_wa:${session_id}:${Date.now()}`;
      const attribution = captureAttribution();
      const customData = {
        contact_method: 'whatsapp',
        button_location: location,
        phone_number_clicked: phone,
        content_type: 'product',
        currency: 'BDT',
        traffic_source: attribution.utm_source,
        campaign_name: attribution.utm_campaign,
        adset_name: attribution.utm_content,
        ad_name: attribution.utm_term,
      };

      // 1. Browser Pixel Contact
      void trackMetaEvent('Contact', customData, { eventId });

      // 2. Server CAPI Contact (same event_id ⇒ Meta dedups)
      void supabase.functions.invoke('mc-meta-capi', {
        body: {
          event_name: 'Contact',
          event_id: eventId,
          event_time: Math.floor(Date.now() / 1000),
          event_source_url: typeof window !== 'undefined' ? window.location.href : undefined,
          user_data: {
            fbp: attribution.fbp,
            fbc: attribution.fbc,
            country: 'bd',
          },
          custom_data: customData,
          _source: 'whatsapp_widget',
        },
      }).catch(() => { /* never block UX */ });
    } catch { /* never block UX */ }
  };

  const handleSend = () => {
    fireWhatsAppContact('whatsapp_floating_send');
    const text = message.trim() || defaultMessage;
    const href = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    window.open(href, '_blank', 'noopener,noreferrer');
    setMessage('');
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Chat Popup */}
      {open && (
        <div className="fixed z-50 bottom-36 right-4 md:bottom-20 md:right-6 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3" style={{ backgroundColor: '#075E54' }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: '#25D366' }}>
              <MessageCircle className="h-5 w-5 text-white" fill="white" strokeWidth={0} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm truncate">WhatsApp Chat</p>
              <p className="text-green-200 text-xs">সাধারণত কয়েক মিনিটে উত্তর দেই</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-white/80 hover:text-white p-1 rounded-full transition-colors"
              aria-label="Close chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Chat Body */}
          <div className="bg-[#ECE5DD] px-4 py-5">
            <div className="bg-white rounded-lg px-3 py-2 shadow-sm max-w-[85%] relative">
              <div className="absolute -left-1.5 top-2 w-3 h-3 bg-white rotate-45" />
              <p className="text-sm text-gray-800 relative z-10">
                আসসালামু আলাইকুম! 👋<br />
                কিভাবে সাহায্য করতে পারি?
              </p>
              <p className="text-[10px] text-gray-400 text-right mt-1 relative z-10">just now</p>
            </div>
          </div>

          {/* Input Area */}
          <div className="bg-[#F0F0F0] px-3 py-2 flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="মেসেজ লিখুন..."
              rows={1}
              className="flex-1 resize-none rounded-full bg-white px-4 py-2 text-sm border-0 outline-none focus:ring-1 focus:ring-green-400 max-h-20"
              style={{ minHeight: '36px' }}
            />
            <button
              onClick={handleSend}
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white transition-transform hover:scale-105 active:scale-95"
              style={{ backgroundColor: '#25D366' }}
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Button */}
      <button
        onClick={() => {
          setOpen((v) => {
            const next = !v;
            if (next) fireWhatsAppContact('whatsapp_floating_button');
            return next;
          });
        }}
        aria-label="Chat on WhatsApp"
        data-floating-contact
        className="fixed z-50 bottom-20 right-4 md:bottom-6 md:right-6 flex items-center justify-center w-14 h-14 rounded-full shadow-lg hover:scale-110 active:scale-95 transition-transform duration-200"
        style={{ backgroundColor: '#25D366' }}
      >
        {!open && (
          <span className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ backgroundColor: '#25D366', animationDuration: '4s', willChange: 'transform, opacity' }} />
        )}
        {open ? (
          <X className="h-6 w-6 text-white relative z-10" />
        ) : (
          <MessageCircle className="h-6 w-6 text-white relative z-10" fill="white" strokeWidth={0} />
        )}
      </button>
    </>
  );
};

export default WhatsAppFloatingButton;
