import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash },
    });

    return { id: user.id, email: user.email, role: user.role };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Email atau password salah');
    }

    return this.buildTokens(user.id, user.email, user.role);
  }

  async refresh(refreshToken?: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token tidak ditemukan');
    }

    let payload: { sub: string };
    try {
      payload = this.jwtService.verify(refreshToken);
    } catch {
      throw new UnauthorizedException('Refresh token tidak valid');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user || user.refreshToken !== refreshToken) {
      throw new UnauthorizedException('Refresh token tidak valid');
    }

    return this.buildTokens(user.id, user.email, user.role);
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return;

    await this.prisma.user.updateMany({
      where: { refreshToken },
      data: { refreshToken: null },
    });
  }

  private async buildTokens(sub: string, email: string, role: string) {
    const accessToken = this.jwtService.sign(
      { sub, email, role },
      { expiresIn: '15m' },
    );
    const refreshToken = this.jwtService.sign(
      { sub, email, role },
      { expiresIn: '7d' },
    );

    await this.prisma.user.update({
      where: { id: sub },
      data: { refreshToken },
    });

    return { accessToken, refreshToken, user: { id: sub, email, role } };
  }
}