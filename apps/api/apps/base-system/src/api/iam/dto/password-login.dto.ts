import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class PasswordLoginDto {
  @ApiProperty({ description: '账户/邮箱/手机号' })
  @IsString()
  @IsNotEmpty()
  readonly identifier: string;

  @ApiProperty({ description: '密码', example: '123456' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  readonly password: string;

  @IsOptional()
  @Matches(/^\d{6}$/, { message: '请输入 6 位验证码' })
  readonly mfaCode?: string;
}
