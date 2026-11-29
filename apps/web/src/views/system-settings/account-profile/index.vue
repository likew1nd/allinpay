<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { FormRules } from 'element-plus';
import { useForm } from '@/hooks/common/form';
import { $t } from '@/locales';
import { changeAccountPassword, fetchAccountProfile, updateAccountProfile } from '@/service/api';

const profile = ref<Api.Auth.AccountProfile | null>(null);
const details = ref({ nickName: '', email: '', phoneNumber: '' });
const passwords = ref({ current: '', next: '', confirm: '' });
const loading = ref(false);
const savingDetails = ref(false);
const savingPassword = ref(false);
const { formRef: detailsForm, validate: validateDetails } = useForm();
const { formRef: passwordForm, validate: validatePassword } = useForm();

const detailsRules: FormRules = {
  nickName: [{ required: true, whitespace: true, message: $t('form.required') }],
  email: [{ type: 'email', message: $t('form.email.invalid') }]
};
const passwordRules: FormRules = {
  current: [{ required: true, message: $t('form.pwd.required') }],
  next: [{ required: true, min: 6, message: $t('page.accountProfile.passwordLength') }],
  confirm: [
    { required: true, message: $t('form.confirmPwd.required') },
    { validator: (_rule, value) => value === passwords.value.next, message: $t('form.confirmPwd.invalid') }
  ]
};

function applyProfile(data: Api.Auth.AccountProfile) {
  profile.value = data;
  details.value = { nickName: data.nickName, email: data.email ?? '', phoneNumber: data.phoneNumber ?? '' };
}

async function loadProfile() {
  loading.value = true;
  try {
    const { data, error } = await fetchAccountProfile();
    if (!error) applyProfile(data);
  } finally {
    loading.value = false;
  }
}

async function saveDetails() {
  if (!profile.value || savingDetails.value) return;
  savingDetails.value = true;
  try {
    await validateDetails();
    const { data, error } = await updateAccountProfile({
      nickName: details.value.nickName.trim(),
      email: details.value.email.trim() || null,
      phoneNumber: details.value.phoneNumber.trim() || null
    });
    if (error) return;
    applyProfile(data);
    window.$message?.success($t('common.updateSuccess'));
  } finally {
    savingDetails.value = false;
  }
}

async function savePassword() {
  if (savingPassword.value) return;
  savingPassword.value = true;
  try {
    await validatePassword();
    const { error } = await changeAccountPassword(passwords.value.current, passwords.value.next);
    if (error) return;
    passwords.value = { current: '', next: '', confirm: '' };
    passwordForm.value?.clearValidate();
    window.$message?.success($t('page.accountProfile.passwordUpdated'));
  } finally {
    savingPassword.value = false;
  }
}

onMounted(loadProfile);
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-16px lg:grid-cols-2">
    <ElCard v-loading="loading" class="card-wrapper">
      <template #header>{{ $t('page.accountProfile.details') }}</template>
      <ElForm
        v-if="profile"
        ref="detailsForm"
        :model="details"
        :rules="detailsRules"
        :disabled="savingDetails"
        label-position="top"
        @submit.prevent="saveDetails"
      >
        <ElFormItem :label="$t('page.login.common.accountLabel')">
          <ElInput :model-value="profile.username" readonly />
        </ElFormItem>
        <ElFormItem :label="$t('page.manage.user.nickName')" prop="nickName">
          <ElInput v-model="details.nickName" maxlength="191" autocomplete="nickname" />
        </ElFormItem>
        <ElFormItem :label="$t('page.manage.user.userEmail')" prop="email">
          <ElInput v-model="details.email" maxlength="191" inputmode="email" autocomplete="email" />
        </ElFormItem>
        <ElFormItem :label="$t('page.manage.user.userPhone')" prop="phoneNumber">
          <ElInput v-model="details.phoneNumber" maxlength="191" inputmode="tel" autocomplete="tel" />
        </ElFormItem>
        <ElButton type="primary" native-type="submit" :loading="savingDetails">
          {{ $t('page.accountProfile.saveDetails') }}
        </ElButton>
      </ElForm>
      <ElButton v-else-if="!loading" @click="loadProfile">{{ $t('common.refresh') }}</ElButton>
    </ElCard>
    <ElCard class="card-wrapper">
      <template #header>{{ $t('page.accountProfile.changePassword') }}</template>
      <ElForm
        ref="passwordForm"
        :model="passwords"
        :rules="passwordRules"
        :disabled="savingPassword"
        label-position="top"
        @submit.prevent="savePassword"
      >
        <ElFormItem :label="$t('page.accountProfile.currentPassword')" prop="current">
          <ElInput v-model="passwords.current" type="password" show-password autocomplete="current-password" />
        </ElFormItem>
        <ElFormItem :label="$t('page.accountProfile.newPassword')" prop="next">
          <ElInput v-model="passwords.next" type="password" show-password autocomplete="new-password" />
        </ElFormItem>
        <ElFormItem :label="$t('page.accountProfile.confirmPassword')" prop="confirm">
          <ElInput v-model="passwords.confirm" type="password" show-password autocomplete="new-password" />
        </ElFormItem>
        <ElButton type="primary" native-type="submit" :loading="savingPassword">
          {{ $t('page.accountProfile.changePassword') }}
        </ElButton>
      </ElForm>
    </ElCard>
  </div>
</template>
