import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ProfileUpdateDto {
  @IsString()
  @Matches(/\S/, { message: '请输入昵称' })
  @MaxLength(191)
  nickName: string;

  @IsOptional()
  @IsEmail({}, { message: '请输入有效的邮箱地址' })
  @MaxLength(191)
  email: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(191)
  phoneNumber: string | null;
}

export class ProfilePasswordDto {
  @IsString()
  @MinLength(1, { message: '请输入当前密码' })
  currentPassword: string;

  @IsString()
  @MinLength(6, { message: '新密码至少需要 6 个字符' })
  newPassword: string;
}
