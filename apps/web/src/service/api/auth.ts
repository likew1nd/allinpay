import { request } from '../request';

/**
 * Login
 *
 * @param userName User name
 * @param password Password
 */
export function fetchLogin(userName: string, password: string, mfaCode?: string) {
  return request<Api.Auth.LoginToken | { mfaRequired: true }>({
    url: '/auth/login',
    method: 'post',
    data: {
      identifier: userName,
      password,
      mfaCode
    }
  });
}

/** Get user info */
export function fetchGetUserInfo() {
  return request<Api.Auth.UserInfo>({ url: '/auth/getUserInfo' });
}

export function fetchAccountProfile() {
  return request<Api.Auth.AccountProfile>({ url: '/auth/profile' });
}

export function updateAccountProfile(data: Omit<Api.Auth.AccountProfile, 'username'>) {
  return request<Api.Auth.AccountProfile>({ url: '/auth/profile', method: 'patch', data });
}

export function changeAccountPassword(currentPassword: string, newPassword: string) {
  return request({ url: '/auth/profile/password', method: 'patch', data: { currentPassword, newPassword } });
}

/**
 * Refresh token
 *
 * @param refreshToken Refresh token
 */
export function fetchRefreshToken(refreshToken: string) {
  return request<Api.Auth.LoginToken>({
    url: '/auth/refreshToken',
    method: 'post',
    data: {
      refreshToken
    }
  });
}

/**
 * return custom backend error
 *
 * @param code error code
 * @param msg error message
 */
export function fetchCustomBackendError(code: string, msg: string) {
  return request({ url: '/auth/error', params: { code, msg } });
}
