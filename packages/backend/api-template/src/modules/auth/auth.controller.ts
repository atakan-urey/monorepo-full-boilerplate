import { Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public, ZodBody } from '@boilerplate/shared-backend/nestjs';
import { loginSchema, simpleRegisterSchema } from '@boilerplate/shared-validation';
import { AuthService } from './auth.service';

/**
 * Auth Controller
 *
 * All auth routes are public (no JWT required).
 * Uses Zod schemas from shared-validation for request validation.
 */
@Controller('auth')
@ApiTags('Auth')
@Public()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@ZodBody(loginSchema) body: { email: string; password: string }) {
    const data = await this.authService.login(body.email, body.password);
    return { success: true, data };
  }

  @Post('register')
  async register(
    @ZodBody(simpleRegisterSchema) body: { email: string; password: string; name: string },
  ) {
    const data = await this.authService.register(body.email, body.password, body.name);
    return { success: true, data };
  }
}
