import type { AdminUser, CustomerUser } from '../shared/types';

export type WorkerBindings = Env & {
  MEDIA?: R2Bucket;
  ADMIN_SETUP_TOKEN?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  WHATSAPP_API_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  NTFY_TOPIC?: string;
  CALLMEBOT_API_KEY?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
};

export interface AppVariables {
  requestId: string;
  customer: CustomerUser | null;
  admin: AdminUser | null;
  cartId: string | null;
}

export interface AppEnv {
  Bindings: WorkerBindings;
  Variables: AppVariables;
}
