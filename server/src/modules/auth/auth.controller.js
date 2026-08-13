import { env } from '../../config/env.js';
import { currentUser, login } from './auth.service.js';

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: 8 * 60 * 60 * 1000,
};

export async function loginController(request, response) {
  const result = await login(request.validated.body);
  response.cookie(env.COOKIE_NAME, result.token, cookieOptions);
  response.json({ success: true, data: result.user });
}

export async function currentController(request, response) {
  response.json({ success: true, data: await currentUser(request.user.id) });
}

export function logoutController(_request, response) {
  response.clearCookie(env.COOKIE_NAME, cookieOptions);
  response.json({ success: true, data: { message: 'Tizimdan chiqildi.' } });
}
