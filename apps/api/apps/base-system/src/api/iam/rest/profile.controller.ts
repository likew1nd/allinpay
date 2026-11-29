import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Patch,
  Request,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';

import { Password } from '@app/base-system/lib/bounded-contexts/iam/authentication/domain/password.value-object';

import { ApiRes } from '@lib/infra/rest/res.response';
import { PrismaService } from '@lib/shared/prisma/prisma.service';
import { IAuthentication } from '@lib/typings/global';

import { ProfilePasswordDto, ProfileUpdateDto } from '../dto/profile.dto';

const profileFields = { username: true, nickName: true, email: true, phoneNumber: true } as const;
type ProfileRequest = { user: IAuthentication };

@ApiTags('账号资料')
@Controller('auth/profile')
export class ProfileController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: '查询当前登录用户的账号资料' })
  async getProfile(@Request() { user }: ProfileRequest) {
    return ApiRes.success(await this.prisma.sysUser.findUniqueOrThrow({
      where: { id: user.uid },
      select: profileFields,
    }));
  }

  @Patch()
  @ApiOperation({ summary: '更新当前登录用户的账号资料' })
  async updateProfile(@Request() { user }: ProfileRequest, @Body() dto: ProfileUpdateDto) {
    try {
      return ApiRes.success(await this.prisma.sysUser.update({
        where: { id: user.uid },
        data: {
          nickName: dto.nickName.trim(),
          email: dto.email,
          phoneNumber: dto.phoneNumber?.trim() || null,
          updatedBy: user.uid,
        },
        select: profileFields,
      }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('邮箱或手机号已被其他账号使用');
      }
      throw error;
    }
  }

  @Patch('password')
  @ApiOperation({ summary: '验证当前密码并修改当前登录用户的密码' })
  async changePassword(@Request() { user }: ProfileRequest, @Body() dto: ProfilePasswordDto) {
    const { password } = await this.prisma.sysUser.findUniqueOrThrow({
      where: { id: user.uid },
      select: { password: true },
    });
    if (!(await Password.fromHashed(password).compare(dto.currentPassword))) {
      throw new BadRequestException('当前密码错误');
    }
    const newPassword = await Password.hash(dto.newPassword);
    const result = await this.prisma.sysUser.updateMany({
      where: { id: user.uid, password, status: 'ENABLED' },
      data: { password: newPassword.getValue(), updatedBy: user.uid },
    });
    if (!result.count) throw new ConflictException('账号状态或密码已变化，请重新登录');
    return ApiRes.ok();
  }
}
