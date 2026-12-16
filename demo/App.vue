<script setup lang="ts">
import { computed, reactive } from 'vue';

const form = reactive({
  name: '',
  mobile: '',
  email: '',
  idCard: '',
  address: '',
  creditCode: '',
  landline: '',
});

const nativeForm = reactive({
  name: '',
  email: '',
  password: '',
});

const stateJson = computed(() => JSON.stringify({ form, nativeForm }, null, 2));

function reset(): void {
  form.name = '';
  form.mobile = '';
  form.email = '';
  form.idCard = '';
  form.address = '';
  form.creditCode = '';
  form.landline = '';
  nativeForm.name = '';
  nativeForm.email = '';
  nativeForm.password = '';
}
</script>

<template>
  <div class="page">
    <header class="hero">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">F</div>
        <div>
          <h1>FormMint <span>Vue 表单验证台</span></h1>
          <p>用于验证 Chrome 扩展在 Vue 3 <code>v-model</code> 表单中的填入与状态同步。</p>
        </div>
      </div>
      <div class="hints">
        <span><kbd>Alt</kbd>+<kbd>S</kbd> 打开面板</span>
        <span><kbd>Alt</kbd>+<kbd>1/2/3</kbd> 直填手机/邮箱/身份证</span>
      </div>
    </header>

    <main class="layout">
      <section class="card">
        <div class="card-head">
          <div>
            <h2>Element Plus 表单</h2>
            <p>所有字段均通过 <code>v-model</code> 绑定到响应式对象，填入后右侧状态应同步更新。</p>
          </div>
          <span class="tag">el-input · Vue 3</span>
        </div>

        <el-form label-position="top" class="demo-form" @submit.prevent>
          <div class="field-block" data-field="name">
            <el-form-item label="联系人姓名">
              <el-input v-model="form.name" placeholder="请输入联系人姓名" clearable />
            </el-form-item>
          </div>
          <div class="field-two">
            <div class="field-block" data-field="mobile">
              <el-form-item label="联系电话">
                <el-input v-model="form.mobile" placeholder="请输入手机号" maxlength="11" />
              </el-form-item>
            </div>
            <div class="field-block" data-field="landline">
              <el-form-item label="座机">
                <el-input v-model="form.landline" placeholder="区号-号码" />
              </el-form-item>
            </div>
          </div>
          <div class="field-block" data-field="email">
            <el-form-item label="联系邮箱">
              <el-input v-model="form.email" placeholder="name@example.com" />
            </el-form-item>
          </div>
          <div class="field-block" data-field="idCard">
            <el-form-item label="身份证号">
              <el-input v-model="form.idCard" placeholder="18 位身份证号" maxlength="18" />
            </el-form-item>
          </div>
          <div class="field-block" data-field="address">
            <el-form-item label="详细地址">
              <el-input v-model="form.address" type="textarea" :rows="2" placeholder="省市区 + 街道门牌" />
            </el-form-item>
          </div>
          <div class="field-block" data-field="creditCode">
            <el-form-item label="统一社会信用代码">
              <el-input v-model="form.creditCode" placeholder="18 位统一社会信用代码" maxlength="18" />
            </el-form-item>
          </div>
        </el-form>
      </section>

      <div class="side">
        <section class="card">
          <div class="card-head">
            <div>
              <h2>原生 Vue <code>v-model</code></h2>
              <p>验证普通 <code>input</code> 与敏感字段保护。</p>
            </div>
            <span class="tag">原生 input</span>
          </div>
          <div class="native-form">
            <label class="native-field" data-field="native-name">
              <span>姓名</span>
              <input id="native-name" v-model="nativeForm.name" autocomplete="off" placeholder="原生 input" />
            </label>
            <label class="native-field" data-field="native-email">
              <span>邮箱</span>
              <input id="native-email" v-model="nativeForm.email" type="email" autocomplete="off" placeholder="原生 email" />
            </label>
            <label class="native-field" data-field="native-password">
              <span>登录密码 <em>应被保护</em></span>
              <input
                id="native-password"
                v-model="nativeForm.password"
                type="password"
                autocomplete="current-password"
                placeholder="敏感字段不会填充"
              />
            </label>
          </div>
        </section>

        <section class="card state-card">
          <div class="state-head">
            <div>
              <h2>响应式状态</h2>
              <p>实时展示 Vue 中绑定到的数据。</p>
            </div>
            <button type="button" class="reset-btn" @click="reset">清空</button>
          </div>
          <pre data-testid="state">{{ stateJson }}</pre>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
:global(*) {
  box-sizing: border-box;
}

:global(body) {
  margin: 0;
  min-height: 100vh;
  color: #0f172a;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB",
    "Microsoft YaHei", "Noto Sans SC", sans-serif;
  background:
    radial-gradient(900px 460px at 8% -8%, rgba(45, 212, 191, 0.16), transparent 60%),
    radial-gradient(760px 420px at 100% 0%, rgba(251, 191, 36, 0.1), transparent 62%),
    #f3f7f6;
  -webkit-font-smoothing: antialiased;
}

.page {
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: 32px 24px 56px;
}

.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 13px;
}

.brand-mark {
  position: relative;
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 13px;
  background: linear-gradient(145deg, #0f766e 0%, #14b8a6 100%);
  color: #fff;
  font-size: 23px;
  font-weight: 800;
  line-height: 42px;
  text-align: center;
  box-shadow: 0 10px 24px rgba(13, 148, 136, 0.25);
}

.brand-mark::after {
  content: "";
  position: absolute;
  right: -3px;
  bottom: -3px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #f3f7f6;
  background: #fbbf24;
}

.hero h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 760;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.hero h1 span {
  margin-left: 5px;
  color: #0f766e;
  font-weight: 650;
}

.hero p {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 13px;
}

.hero code,
.card-head code {
  padding: 1px 5px;
  border-radius: 4px;
  background: #eef2f6;
  color: #334155;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.92em;
}

.hints {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hints span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 6px 10px;
  border: 1px solid rgba(15, 118, 110, 0.16);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
  color: #475569;
  font-size: 11.5px;
  white-space: nowrap;
}

kbd {
  display: inline-block;
  padding: 1px 5px;
  border: 1px solid #dbe3e9;
  border-bottom-width: 2px;
  border-radius: 5px;
  background: #fff;
  color: #334155;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.4;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 16px;
  align-items: start;
}

.side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card {
  padding: 22px 22px 20px;
  border: 1px solid #e6edf1;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.03),
    0 12px 32px rgba(15, 23, 42, 0.04);
}

.card-head,
.state-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.card h2 {
  margin: 0;
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.card-head p,
.state-head p {
  margin: 3px 0 0;
  color: #64748b;
  font-size: 12.5px;
  line-height: 1.6;
}

.tag {
  flex: none;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(13, 148, 136, 0.1);
  color: #0f766e;
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
}

.field-two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.demo-form :deep(.el-form-item) {
  margin-bottom: 15px;
}

.demo-form :deep(.el-form-item__label) {
  margin-bottom: 5px;
  color: #334155;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
}

.demo-form :deep(.el-input__wrapper),
.demo-form :deep(.el-textarea__inner) {
  border-radius: 10px;
  box-shadow: 0 0 0 1px #dbe3e9 inset;
  transition: box-shadow 0.15s ease;
}

.demo-form :deep(.el-input__wrapper:hover),
.demo-form :deep(.el-textarea__inner:hover) {
  box-shadow: 0 0 0 1px #b8c7d1 inset;
}

.demo-form :deep(.el-input__wrapper.is-focus),
.demo-form :deep(.el-textarea__inner:focus) {
  box-shadow: 0 0 0 1.5px #0d9488 inset, 0 0 0 3px rgba(13, 148, 136, 0.12);
}

.demo-form :deep(.el-input__inner),
.demo-form :deep(.el-textarea__inner) {
  color: #0f172a;
  font-size: 13px;
}

.native-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.native-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: #334155;
  font-size: 12.5px;
  font-weight: 600;
}

.native-field em {
  margin-left: 4px;
  color: #b45309;
  font-size: 10.5px;
  font-style: normal;
  font-weight: 600;
}

.native-field input {
  width: 100%;
  height: 36px;
  padding: 0 11px;
  border: 1px solid #dbe3e9;
  border-radius: 10px;
  outline: none;
  background: #fbfdfd;
  color: #0f172a;
  font-family: inherit;
  font-size: 13px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
}

.native-field input:focus {
  border-color: #0d9488;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.12);
}

.state-card {
  background: #0f172a;
  border-color: #1e293b;
  color: #e2e8f0;
}

.state-head h2 {
  color: #f8fafc;
}

.state-head p {
  color: #94a3b8;
}

.reset-btn {
  flex: none;
  padding: 6px 10px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  color: #cbd5e1;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.reset-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.state-card pre {
  margin: 0;
  max-height: 380px;
  overflow: auto;
  padding: 12px 13px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(2, 6, 23, 0.55);
  color: #a7f3d0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-all;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .page {
    padding: 22px 14px 40px;
  }

  .field-two {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
