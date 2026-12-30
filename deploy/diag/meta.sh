# Read-only counts about Meta Purchase events (no names, phones or order numbers). Output is encrypted by the caller.
CNF=$(mktemp); chmod 600 "$CNF"; cat > "$CNF"
q() { echo "## $1"; mysql --defaults-extra-file="$CNF" -t -e "$2" 2>&1; }
D="date_format(convert_tz(created_at,'+00:00','+06:00'),'%m-%d')"
q "config" "select json_remove(value,'$.capi_access_token') from site_settings where \`key\` in ('meta_tracking_config','tracking_hub','google_tracking_config')"
q "server sends per day" "select $D d,event_name,source,success,count(*) n,count(distinct order_id) orders,count(distinct event_id) ids from meta_event_log where event_name in ('Purchase','OrderPlaced','OrderConfirmed') and created_at>now()-interval 4 day group by 1,2,3,4 order by 1,2"
q "purchase records since copy (payload = really sent by this server)" "select date_format(convert_tz(p.sent_at,'+00:00','+06:00'),'%m-%d %H') h, p.status, p.payload is not null real_send, o.purchase_event_status old_status, o.status, o.created_at<'2026-12-30 06:32' old_order, count(*) n from fb_purchase_events p join orders o on o.id=p.order_id where p.sent_at>'2026-12-30 00:00' and (p.payload is not null) group by 1,2,3,4,5,6"
q "orders by day" "select $D d,status,count(*) n from orders where created_at>now()-interval 4 day and is_deleted=0 group by 1,2 order by 1,2"
rm -f "$CNF"
