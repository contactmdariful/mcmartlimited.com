import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import {
  XCircle,
  Loader2,
  RefreshCw,
  ShoppingBag,
  MessageCircle,
  HelpCircle,
  Copy,
  Check,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';

const PaymentCancel = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isProcessing, setIsProcessing] = useState(true);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [retryPath, setRetryPath] = useState<string>('/');
  const [copied, setCopied] = useState(false);

  const orderId = searchParams.get('order_id');
  const cancelToken = searchParams.get('t');

  useEffect(() => {
    const markPaymentFailed = async () => {
      if (!orderId) {
        setIsProcessing(false);
        return;
      }

      try {
        // Fetch order so we can show the order number on the page.
        const { data: order } = await supabase
          .from('orders')
          .select('order_number')
          .eq('id', orderId)
          .maybeSingle();

        if (order?.order_number) {
          setOrderNumber(order.order_number);
        }

        // Landing-only architecture — no /checkout route exists. Retry from site root.
        const retry = '/';
        setRetryPath(retry);

        const baseUrl = window.location.origin;
        const retryUrl = `${baseUrl}${retry}`;

        await supabase.functions.invoke('uddoktapay', {
          body: {
            action: 'mark_failed',
            order_id: orderId,
            retry_url: retryUrl,
            token: cancelToken,
          },
        });
      } catch (error) {
        console.error('Error marking payment as failed:', error);
      } finally {
        setIsProcessing(false);
      }
    };

    markPaymentFailed();
  }, [orderId]);

  const handleCopyOrderNumber = () => {
    if (orderNumber) {
      navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      toast.success('কপি হয়েছে!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWhatsAppContact = () => {
    const message = `আমার অর্ডার নম্বর: ${orderNumber || 'N/A'}। পেমেন্ট সংক্রান্ত সমস্যায় সাহায্য প্রয়োজন।`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 md:py-12">
        <div className="max-w-2xl mx-auto space-y-6">

          {/* Cancel Header */}
          <div className="text-center space-y-4">
            <div className="relative">
              <div className="w-20 h-20 mx-auto rounded-full bg-destructive/10 flex items-center justify-center animate-fade-in">
                {isProcessing ? (
                  <Loader2 className="h-10 w-10 text-destructive animate-spin" />
                ) : (
                  <XCircle className="h-10 w-10 text-destructive" />
                )}
              </div>
            </div>

            <div className="space-y-2 animate-fade-in" style={{ animationDelay: '0.3s', animationFillMode: 'backwards' }}>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                পেমেন্ট বাতিল হয়েছে
              </h1>
              <p className="text-muted-foreground">
                চিন্তা করবেন না! আপনি আবার পেমেন্ট করার চেষ্টা করতে পারেন।
              </p>
            </div>
          </div>

          {/* Order Info Card */}
          {orderNumber && (
            <Card className="overflow-hidden animate-fade-in border-destructive/20" style={{ animationDelay: '0.4s', animationFillMode: 'backwards' }}>
              <div className="bg-destructive/5 px-4 py-3 border-b">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    অর্ডার নম্বর
                  </span>
                  <button
                    onClick={handleCopyOrderNumber}
                    className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'কপি হয়েছে' : 'কপি করুন'}
                  </button>
                </div>
                <p className="text-xl font-bold text-foreground mt-1">{orderNumber}</p>
              </div>

              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                    <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      অর্ডারটি অপেক্ষমাণ আছে
                    </p>
                    <p className="text-sm text-muted-foreground">
                      অর্ডার নিশ্চিত করতে পেমেন্ট সম্পন্ন করুন।
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* What to do Section */}
          <Card className="animate-fade-in bg-muted/30" style={{ animationDelay: '0.5s', animationFillMode: 'backwards' }}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">
                  এখন কী করবেন?
                </h3>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-bold text-primary">
                    1
                  </div>
                  <p className="text-muted-foreground">
                    "পুনরায় পেমেন্ট করুন" বাটনে ক্লিক করে আবার চেষ্টা করুন।
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-bold text-primary">
                    2
                  </div>
                  <p className="text-muted-foreground">
                    আপনার ফোনে retry লিংকসহ একটি SMS পাঠানো হয়েছে।
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-bold text-primary">
                    3
                  </div>
                  <p className="text-muted-foreground">
                    কোনো সমস্যা হলে WhatsApp এ আমাদের সাথে যোগাযোগ করুন।
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="space-y-3 animate-fade-in" style={{ animationDelay: '0.6s', animationFillMode: 'backwards' }}>
            <Button
              onClick={() => navigate(retryPath)}
              disabled={isProcessing}
              className="w-full gap-2"
              size="lg"
            >
              <RefreshCw className="h-4 w-4" />
              পুনরায় পেমেন্ট করুন
              <ChevronRight className="h-4 w-4 ml-auto" />
            </Button>

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={handleWhatsAppContact}
                disabled={isProcessing}
                className="gap-2"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/')}
                disabled={isProcessing}
                className="gap-2"
              >
                <ShoppingBag className="h-4 w-4" />
                হোমে যান
              </Button>
            </div>
          </div>

          {/* Footer Note */}
          <p className="text-center text-xs text-muted-foreground animate-fade-in" style={{ animationDelay: '0.7s', animationFillMode: 'backwards' }}>
            যদি টাকা কেটে নেওয়া হয়, ২৪ ঘণ্টার মধ্যে ফেরত দেওয়া হবে।
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentCancel;
