import { getCookie } from 'hono/cookie';
import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from '../types';
import { sha256Hex } from '../lib/security';
import type { AdminRoleSlug, AdminUser, CustomerUser } from '../../shared/types';

export const CUSTOMER_SESSION_COOKIE = 'ekta_cust_sess';
export const ADMIN_SESSION_COOKIE = 'ekta_admin_sess';
export const CART_COOKIE = 'ekta_cart_id';

export const optionalCustomer: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = getCookie(c, CUSTOMER_SESSION_COOKIE);
  c.set('customer', null);
  if (token) {
    try {
      const tokenHash = await sha256Hex(token);
      const row = await c.env.DB.prepare(
        `SELECT u.id, u.email, u.phone, u.full_name, u.marketing_opt_in, u.whatsapp_opt_in, u.segment, u.created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.scope = 'customer' AND s.expires_at > datetime('now') AND u.is_active = 1`
      )
        .bind(tokenHash)
        .first<CustomerUser>();
      if (row) c.set('customer', row);
    } catch {
      c.set('customer', null);
    }
  }
  await next();
};

export const requireCustomer: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.get('customer')) {
    return c.json({ error: 'Authentication required' }, 401);
  }
  await next();
};

export async function loadAdminFromToken(db: D1Database, token: string): Promise<AdminUser | null> {
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT a.id, a.email, a.full_name, a.phone, a.is_active, a.last_login_at,
              r.id as role_id, r.slug as role_slug, r.name as role_name
       FROM sessions s
       JOIN admin_users a ON a.id = s.admin_user_id
       JOIN roles r ON r.id = a.role_id
       WHERE s.token_hash = ? AND s.scope = 'admin' AND s.expires_at > datetime('now') AND a.is_active = 1`
    )
    .bind(tokenHash)
    .first<{
      id: number;
      email: string;
      full_name: string;
      phone: string | null;
      is_active: number;
      last_login_at: string | null;
      role_id: number;
      role_slug: AdminRoleSlug;
      role_name: string;
    }>();

  if (!row) return null;

  const permsRes = await db
    .prepare(
      `SELECT p.slug FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       WHERE rp.role_id = ?`
    )
    .bind(row.role_id)
    .all<{ slug: string }>();

  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    phone: row.phone,
    role_slug: row.role_slug,
    role_name: row.role_name,
    permissions: permsRes.results.map((r) => r.slug),
    is_active: row.is_active,
    last_login_at: row.last_login_at,
  };
}

export function requireAdmin(requiredPermission?: string): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const token = getCookie(c, ADMIN_SESSION_COOKIE);
    if (!token) {
      return c.json({ error: 'Admin authentication required' }, 401);
    }
    const admin = await loadAdminFromToken(c.env.DB, token);
    if (!admin) {
      return c.json({ error: 'Invalid or expired admin session' }, 401);
    }
    if (
      requiredPermission &&
      admin.role_slug !== 'super_admin' &&
      !admin.permissions.includes(requiredPermission)
    ) {
      return c.json({ error: 'Insufficient permissions for this action' }, 403);
    }
    c.set('admin', admin);
    await next();
  };
}
