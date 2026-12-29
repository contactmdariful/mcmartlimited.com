import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
// Layout removed — landing-only site
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { 
  CreditCard, 
  Loader2, 
  Truck, 
  Copy, 
  Check, 
  MessageCircle, 
  ShoppingBag, 
  Clock, 
  ChevronRight,
  CheckCircle
} from 'lucide-react';
import AnimatedCheckmark from '@/components/common/AnimatedCheckmark';
import Confetti from '@/components/common/Confetti';
import { toast } from 'sonner';

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isVerifying, setIsVerifying] = useState(true);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number | null>(null);

  // UddoktaPay appends ?invoice_id=... to the redirect URL on success.
  // We also accept ?order=... as a fallback (set by us when initiating payment),
  // so that even if the gateway omits invoice_id we can still verify by looking
  // it up from the orders/payments tables.
  const invoiceIdParam = searchParams.get('invoice_id');
  const orderParam = searchParams.get('order');

  useEffect(() => {
    const verifyPayment = async () => {
      // No params at all — show generic success (legacy / direct hit).
      if (!invoiceIdParam && !orderParam) {
        setIsVerifying(false);
        setShowConfetti(true);
        return;
      }

      try {
        let invoiceId = invoiceIdParam;

        // Resolve invoice_id from order_number if needed
        if (!invoiceId && orderParam) {
          const { data: order } = await supabase
            .from('orders')
            .select('id, payment_transaction_id, payment_status')
            .eq('order_number', orderParam)
            .maybeSingle();

          if (order?.payment_transaction_id) {
            invoiceId = order.payment_transaction_id;
          } else if (order?.id) {
            // Fall back to latest pending/completed payment for the order
            const { data: payment } = await supabase
              .from('payments')
              .select('transaction_id')
              .eq('order_id', order.id)
              .eq('payment_method', 'uddoktapay')
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            invoiceId = payment?.transaction_id ?? null;
          }

          // If we already know the order is paid, just show success without verifying again
          if (order?.payment_status === 'paid') {
            setOrderNumber(orderParam);
            setShowConfetti(true);
            setIsVerifying(false);
            return;
          }
        }

        if (!invoiceId) {
          // Couldn't resolve invoice — still show success page with the order number
          // (admin/webhook will have updated the order independently).
          if (orderParam) setOrderNumber(orderParam);
          setShowConfetti(true);
          setIsVerifying(false);
          return;
        }

        const { data, error: verifyError } = await supabase.functions.invoke('uddoktapay', {
          body: { action: 'verify', invoice_id: invoiceId },
        });

        if (verifyError) throw verifyError;
        if (!data?.success) {
          throw new Error(data?.message || 'পেমেন্ট ভেরিফিকেশন ব্যর্থ হয়েছে');
        }

        if (data?.order_number) {
          setOrderNumber(data.order_number);
          // The edge function now sends the customer's "order confirmed" SMS itself
          // (with idempotency), so we no longer need to invoke order-status-notification here.
        } else if (orderParam) {
          setOrderNumber(orderParam);
        }
        if (data?.amount) {
          setPaymentAmount(data.amount);
        }
        setShowConfetti(true);
      } catch (err) {
        console.error('Payment verification error:', err);
        setError('পেমেন্ট ভেরিফিকেশনে সমস্যা হয়েছে');
      } finally {
        setIsVerifying(false);
      }
    };

    verifyPayment();
  }, [invoiceIdParam, orderParam]);

  const handleCopyOrderNumber = () => {
    if (orderNumber) {
      navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      toast.success('কপি হয়েছে!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWhatsAppShare = () => {
    const message = `আমার অর্ডার নম্বর: ${orderNumber || invoiceIdParam}। পেমেন্ট সম্পন্ন হয়েছে।`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-16 text-center">
          <Loader2 className="h-12 w-12 mx-auto animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">পেমেন্ট ভেরিফাই করা হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-16 text-center">
          <div className="max-w-md mx-auto space-y-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-destructive/20 flex items-center justify-center">
              <span className="text-4xl">❌</span>
            </div>
            <h1 className="text-2xl font-bold">{error}</h1>
            <Button onClick={() => navigate('/')}>
              দোকানে ফিরে যান
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const estimatedDelivery = '২-৪ দিন';

  return (
    <div className="min-h-screen bg-background">
      {showConfetti && <Confetti duration={5000} pieceCount={80} />}
      
      <div className="container mx-auto px-4 py-6 md:py-12">
        <div className="max-w-2xl mx-auto space-y-6">
          
          {/* Success Header */}
          <div className="text-center space-y-4">
            <AnimatedCheckmark size="lg" />
            
            <div className="space-y-2 animate-fade-in" style={{ animationDelay: '0.5s', animationFillMode: 'backwards' }}>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                পেমেন্ট সফল হয়েছে!
              </h1>
              <p className="text-muted-foreground">
                আপনার পেমেন্ট সফলভাবে সম্পন্ন হয়েছে। আপনার অর্ডার প্রক্রিয়াধীন আছে।
              </p>
            </div>
          </div>

          {/* Order Number Card */}
          {(orderNumber || invoiceIdParam) && (
            <Card className="overflow-hidden animate-fade-in border-primary/20" style={{ animationDelay: '0.6s', animationFillMode: 'backwards' }}>
              <div className="bg-primary/5 px-4 py-3 border-b">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    অর্ডার নম্বর
                  </span>
                  {orderNumber && (
                    <button 
                      onClick={handleCopyOrderNumber}
                      className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'কপি হয়েছে' : 'কপি করুন'}
                    </button>
                  )}
                </div>
                <p className="text-xl font-bold text-primary mt-1">{orderNumber || 'প্রসেসিং...'}</p>
              </div>
              
              {/* Estimated Delivery */}
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                    <Truck className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      আনুমানিক ডেলিভারি
                    </p>
                    <p className="font-semibold">{estimatedDelivery}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment Info Card */}
          <Card className="animate-fade-in" style={{ animationDelay: '0.7s', animationFillMode: 'backwards' }}>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">
                  পেমেন্ট তথ্য
                </h3>
              </div>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    স্ট্যাটাস
                  </span>
                  <span className="flex items-center gap-1.5 text-green-600 font-medium">
                    <CheckCircle className="h-4 w-4" />
                    সফল
                  </span>
                </div>
                
                {paymentAmount && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      পরিশোধিত পরিমাণ
                    </span>
                    <span className="font-semibold text-primary">৳{paymentAmount.toLocaleString()}</span>
                  </div>
                )}
                
                {invoiceIdParam && (
                  <>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        ট্রানজেকশন আইডি
                      </span>
                      <span className="font-mono text-xs bg-muted px-2 py-1 rounded">{invoiceIdParam}</span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* What's Next Section */}
          <Card className="animate-fade-in bg-muted/30" style={{ animationDelay: '0.8s', animationFillMode: 'backwards' }}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">
                  এরপর কী হবে?
                </h3>
              </div>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-bold text-primary">
                    1
                  </div>
                  <p className="text-muted-foreground">
                    আপনার অর্ডার নিশ্চিত হয়েছে এবং প্যাকিং শুরু হবে।
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-bold text-primary">
                    2
                  </div>
                  <p className="text-muted-foreground">
                    শীঘ্রই আপনার অর্ডার কুরিয়ারে হস্তান্তর করা হবে।
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-bold text-primary">
                    3
                  </div>
                  <p className="text-muted-foreground">
                    ডেলিভারি হলে আপনাকে SMS এর মাধ্যমে জানানো হবে।
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="space-y-3 animate-fade-in" style={{ animationDelay: '0.9s', animationFillMode: 'backwards' }}>
            <Button 
              onClick={() => navigate(orderNumber ? `/track-order?order=${encodeURIComponent(orderNumber)}` : '/track-order')} 
              className="w-full gap-2"
              size="lg"
            >
              <Truck className="h-4 w-4" />
              অর্ডার ট্র্যাক করুন
              <ChevronRight className="h-4 w-4 ml-auto" />
            </Button>
            
            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                onClick={handleWhatsAppShare}
                className="gap-2"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </Button>
              <Button 
                variant="outline" 
                onClick={() => navigate('/')}
                className="gap-2"
              >
                <ShoppingBag className="h-4 w-4" />
                চালিয়ে যান
              </Button>
            </div>
          </div>

          {/* Footer Note */}
          <p className="text-center text-xs text-muted-foreground animate-fade-in" style={{ animationDelay: '1s', animationFillMode: 'backwards' }}>
            যেকোনো প্রশ্নের জন্য আমাদের সাথে যোগাযোগ করুন।
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
