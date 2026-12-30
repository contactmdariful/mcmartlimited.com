# Read-only Meta audit (no names, phones or order numbers). The caller encrypts the output.
CNF=$(mktemp); chmod 600 "$CNF"; cat > "$CNF"
q() { echo "## $1"; mysql --defaults-extra-file="$CNF" -t -e "$2" 2>&1 | grep -v Deprecated; }
z() { echo "date_format(convert_tz($1,'+00:00','+06:00'),'%m-%d %H:%i')"; }
G="'2026-12-30 05:00:00'"
q "now" "select $(z 'utc_timestamp()') now_dhaka"
q "config" "select json_extract(value,'$.purchase_on_confirm') poc, json_extract(value,'$.purchase_on_confirm_enabled') poc_en, json_extract(value,'$.extra_pixel_ids') extra, json_extract(value,'$.server_capi_enabled') capi, json_extract(value,'$.browser_pixel_enabled') px from site_settings where \`key\`='meta_tracking_config'"
q "all events this server sent since go-live" "select event_name,source,success,count(*) n,count(distinct event_id) ids,count(distinct order_id) orders from meta_event_log where created_at>=$G group by 1,2,3 order by 1,2"
q "every purchase" "select $(z m.created_at) sent, m.success, m.http_status http, $(z o.created_at) ordered, o.status status_now, o.purchase_event_status mark, (select $(z 'min(e.created_at)') from order_events e where e.order_id=o.id and e.field='status' and e.new_value='confirmed') confirmed_at, (select group_concat(e.new_value order by e.created_at separator '>') from order_events e where e.order_id=o.id and e.field='status') history, (select count(*) from orders x where x.customer_phone=o.customer_phone and x.is_deleted=0 and x.created_at>=$G) same_phone_orders from meta_event_log m left join orders o on o.id=m.order_id where m.event_name='Purchase' and m.created_at>=$G order by m.created_at"
q "orders with more than one purchase sent" "select count(*) n from (select order_id from meta_event_log where event_name='Purchase' and success=1 group by order_id having count(*)>1) t"
q "orders placed since go-live by status" "select status,count(*) n from orders where created_at>=$G and is_deleted=0 group by 1"
q "cancelled orders since go-live that had a purchase" "select count(*) n from orders o join fb_purchase_events p on p.order_id=o.id and p.status='sent' and p.payload is not null where o.status in ('cancelled','returned','abandoned','pending') and p.sent_at>=$G"
q "value check" "select json_extract(payload,'$.data[0].custom_data.value') sent_value, json_extract(payload,'$.custom_data.value') sent_value2, o.total from fb_purchase_events p join orders o on o.id=p.order_id where p.payload is not null and p.sent_at>=$G"
rm -f "$CNF"
