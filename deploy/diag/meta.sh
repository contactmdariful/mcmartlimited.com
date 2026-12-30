# Read-only counts of Meta Purchase events (no names, phones or order numbers). The caller encrypts the output.
CNF=$(mktemp); chmod 600 "$CNF"; cat > "$CNF"
q() { echo "## $1"; mysql --defaults-extra-file="$CNF" -t -e "$2" 2>&1 | grep -v Deprecated; }
T="date_format(convert_tz(created_at,'+00:00','+06:00'),'%m-%d %H:%i')"
q "now" "select date_format(convert_tz(utc_timestamp(),'+00:00','+06:00'),'%m-%d %H:%i') now_dhaka"
q "purchase events sent by this server" "select success,count(*) events,count(distinct order_id) orders,count(distinct event_id) ids, min($T) first, max($T) last from meta_event_log where event_name='Purchase' group by 1"
q "each" "select $T sent_dhaka, success, http_status, source from meta_event_log where event_name='Purchase' order by created_at"
q "other order events" "select event_name,success,count(*) n from meta_event_log where event_name in ('OrderPlaced','OrderConfirmed') group by 1,2"
q "orders placed today by status" "select status,count(*) n from orders where created_at>='2026-12-29 18:00' and is_deleted=0 group by 1"
q "confirmed or later, placed after switch, with no Purchase yet" "select count(*) n from orders o where o.created_at>='2026-12-30 06:32' and o.is_deleted=0 and o.status in ('confirmed','shipped','delivered') and not exists(select 1 from fb_purchase_events p where p.order_id=o.id and p.status='sent')"
rm -f "$CNF"
