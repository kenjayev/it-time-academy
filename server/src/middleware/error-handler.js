import { Prisma } from '@prisma/client';
import { AppError } from '../lib/app-error.js';

const uniqueMessages = {
  pinfl: 'Bu JShShIR bilan xodim mavjud.',
  email: 'Bu email allaqachon ishlatilgan.',
  code: 'Bu kod allaqachon ishlatilgan.',
};

export function errorHandler(error, _request, response, _next) {
  if (error instanceof AppError) {
    return response.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
      const key = target.find((item) => uniqueMessages[item]);
      return response
        .status(409)
        .json({ success: false, message: uniqueMessages[key] ?? 'Bu ma’lumot allaqachon mavjud.' });
    }
    if (error.code === 'P2025')
      return response.status(404).json({ success: false, message: 'Ma’lumot topilmadi.' });
  }

  console.error(error);
  return response.status(500).json({
    success: false,
    message: 'Kutilmagan xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.',
  });
}
