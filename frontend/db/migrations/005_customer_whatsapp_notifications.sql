ALTER TABLE booking_notification_jobs DROP CONSTRAINT IF EXISTS booking_notification_jobs_channel_check;
ALTER TABLE booking_notification_jobs ADD CONSTRAINT booking_notification_jobs_channel_check
  CHECK (channel IN ('email', 'whatsapp', 'sms', 'whatsapp_customer'));
