<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch  } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Quill from 'quill';
import 'quill/dist/quill.core.css';
import 'quill/dist/quill.snow.css';
import { oasisApi } from '../../shared/api/oasis.api';
import { OasisMark } from '../../shared/constants/tm.constant';
import { useAlert } from '../../shared/composables/useAlert';
import { vThrottleClick } from '../../shared/directives/throttleClick';


const fontSizeArr = ['14px', '16px', '18px', '20px', '22px'];
const backgroundArr = [
  '#1a1a1a', '#e60000', '#ff9900', '#ffff00', '#008a00', '#0066cc', '#9933ff',
  '#ffffff', '#facccc', '#ffebcc', '#ffffcc', '#cce8cc', '#cce0f5', '#ebd6ff',
  '#bbbbbb', '#f06666', '#ffc266', '#ffff66', '#66b966', '#66a3e0', '#c285ff',
  '#888888', '#a10000', '#b26b00', '#b2b200', '#006100', '#0047b2', '#6b24b2',
  '#444444', '#5c0000', '#663d00', '#666600', '#003700', '#002966', '#3d1466'
];
const Size = Quill.import('attributors/style/size') as { whitelist: string[] };
Size.whitelist = fontSizeArr;
Quill.register(Size as never, true);

const toolbarOptions = [
  [{ size: fontSizeArr }],
  [{ color: [] }, { background: backgroundArr }],
  ['bold', 'italic', 'underline', 'strike'],
  [{ align: [] }],
  ['blockquote'],
  ['link'],
  [{ list: 'ordered' }, { list: 'bullet' }],
  [{ script: 'sub' }, { script: 'super' }],
  ['clean']
];

interface OasisAnnounce {
  title?: string;
  subTitle?: string;
  avatar?: string;
  announceUrl?: string;
  risk?: string;
}

const route = useRoute();
const router = useRouter();
const { showAlert } = useAlert();

const currentStep = ref(0);
const title = ref('');
const subTitle = ref('');
const avatarUrl = ref('');
const posterUrl = ref('');
const agreementAccepted = ref(false);
const busy = ref(false);
const avatarInput = ref<HTMLInputElement | null>(null);
const posterInput = ref<HTMLInputElement | null>(null);
const announcementEditor = ref<HTMLElement | null>(null);
const titleInitial = computed(() => title.value.trim().charAt(0) || '部');
const isEditing = computed(() => route.query.option === 'edit');

let quill: Quill | null = null;
let localAvatarUrl = '';
let localPosterUrl = '';

function getOasisId(): string {
  const value = route.query.oasis_id;
  return typeof value === 'string' ? value : '';
}
// 路由复用处理
function resetCreatorState(): void {
  currentStep.value = 0;
  title.value = '';
  subTitle.value = '';
  avatarUrl.value = '';
  posterUrl.value = '';
  agreementAccepted.value = false;

  if (quill) {
    quill.setText('');
  }
  if (localAvatarUrl) {
    URL.revokeObjectURL(localAvatarUrl);
    localAvatarUrl = '';
  }
  if (localPosterUrl) {
    URL.revokeObjectURL(localPosterUrl);
    localPosterUrl = '';
  }
}

watch(
  () => route.query.oasis_id,
  (newId, oldId) => {
    // 从有 oasis_id 变回无 oasis_id（点击了“创建部落”新入口），重置全部状态
    if (!newId && oldId) {
      resetCreatorState();
      return;
    }
    //从一个 oasis_id 直接切换到另一个 oasis_id（例如编辑其他部落）
    if (newId && oldId && newId !== oldId) {
      resetCreatorState();
      void loadExistingOasis();
    }
  }
);


function moveToStep(step: number): void {
  if (step < 0 || step > currentStep.value || busy.value) return;
  currentStep.value = step;
}


async function loadExistingOasis(): Promise<void> {
  const oasisId = getOasisId();
  if (!oasisId) return;

  busy.value = true;
  try {
    const { data } = await oasisApi.loadAnnounce(oasisId);
    if (data.code !== 200 || !data.announce) {
      showAlert(`加载部落信息失败：${data.message || '未知错误'}`);
      return;
    }

    const announce = data.announce as OasisAnnounce;
    title.value = announce.title || '';
    subTitle.value = announce.subTitle || '';
    avatarUrl.value = announce.avatar || '';
    posterUrl.value = announce.announceUrl || '';
    if (quill && announce.risk) {
      quill.clipboard.dangerouslyPasteHTML(announce.risk);
    }
  } catch (error) {
    console.error('加载部落信息失败:', error);
    showAlert('网络异常或系统繁忙，加载部落信息失败。');
  } finally {
    busy.value = false;
  }
}

async function saveBaseInfo(): Promise<void> {
  const normalizedTitle = title.value.trim();
  const normalizedSubTitle = subTitle.value.trim();
  if (!normalizedTitle || !normalizedSubTitle) {
    showAlert('请填写部落名称和简介。');
    return;
  }

  busy.value = true;
  try {
    const oasisId = getOasisId();
    const { data } = oasisId
      ? await oasisApi.updateOasisBase({ title: normalizedTitle, subTitle: normalizedSubTitle, oasisId })
      : await oasisApi.createOasis({ title: normalizedTitle, subTitle: normalizedSubTitle });

    if (data.code === 2010) {
      showAlert('部落名字已被使用。');
      return;
    }
    if (data.code !== 200) {
      showAlert(`保存基础信息失败：${data.message || '未知错误'}`);
      return;
    }

    if (!oasisId) {
      const createdId = data.oasisId;
      if (createdId === undefined || createdId === null || String(createdId) === '') {
        showAlert('部落已创建，但未能获取部落编号，请刷新后重试。');
        return;
      }
      await router.replace({ query: { ...route.query, oasis_id: String(createdId) } });
    }
    advanceTo(2);
  } catch (error) {
    console.error('保存部落基础信息失败:', error);
    showAlert('网络异常或系统繁忙，保存基础信息失败。');
  } finally {
    busy.value = false;
  }
}

function advanceTo(step: number): void {
  currentStep.value = step;
}

async function validateImage(file: File, minDimension: number): Promise<boolean> {
  if (!['image/png', 'image/jpeg'].includes(file.type)) {
    showAlert('仅支持 PNG、JPG 或 JPEG 格式的图片。');
    return false;
  }
  if (file.size > 6 * 1024 * 1024) {
    showAlert('图片最大为 6MB。');
    return false;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error('无法读取图片'));
      image.src = objectUrl;
    });
    const { width, height } = dimensions;
    if (
      width < minDimension ||
      height < minDimension ||
      width >= 4096 ||
      height >= 4096 ||
      width * height >= 9437184
    ) {
      showAlert(`图片至少为 ${minDimension} × ${minDimension} 像素，单边需小于 4096 像素且总像素需小于 9437184。`);
      return false;
    }
    return true;
  } catch {
    showAlert('无法读取图片，请选择有效的 PNG 或 JPG 图片。');
    return false;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function handleImageInput(event: Event, type: 'avatar' | 'poster'): void {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  void uploadImage(file, type);
}

async function uploadImage(file: File | undefined, type: 'avatar' | 'poster'): Promise<void> {
  if (!file) return;
  const oasisId = getOasisId();
  if (!oasisId) {
    showAlert('部落校验失败，请返回基础信息重新保存。');
    return;
  }
  const minimum = type === 'avatar' ? 99 : 576;
  if (!(await validateImage(file, minimum))) return;

  busy.value = true;
  try {
    const { data } = type === 'avatar'
      ? await oasisApi.putAvatar(oasisId, file)
      : await oasisApi.putAnnounce(oasisId, file);
    if (data.code !== 200) {
      showAlert(`图片上传失败：${data.message || '未知错误'}`);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    if (type === 'avatar') {
      if (localAvatarUrl) URL.revokeObjectURL(localAvatarUrl);
      localAvatarUrl = previewUrl;
      avatarUrl.value = previewUrl;
    } 
    if (type === 'poster') {
      if (localPosterUrl) URL.revokeObjectURL(localPosterUrl);
      localPosterUrl = previewUrl;
      posterUrl.value = previewUrl;
    }
    showAlert(type === 'avatar' ? '部落图标已更新。' : '宣传海报已更新。');
  } catch (error) {
    console.error('部落图片上传失败:', error);
    showAlert('图片上传失败，请检查图片格式和大小后重试。');
  } finally {
    busy.value = false;
  }
}

async function saveAnnouncement(): Promise<void> {
  const oasisId = getOasisId();
  if (!oasisId || !quill) {
    showAlert('部落校验失败，请返回基础信息重新保存。');
    return;
  }

  const risk = quill.getSemanticHTML();
  if (risk.length > 25000) {
    showAlert('公告内容长度超出容量，请调整后重试。');
    return;
  }

  busy.value = true;
  try {
    const { data } = await oasisApi.updateOasisRisk({ risk, oasisId });
    if (data.code !== 200) {
      showAlert(`保存欢迎公告失败：${data.message || '未知错误'}`);
      return;
    }
    advanceTo(5);
  } catch (error) {
    console.error('保存欢迎公告失败:', error);
    showAlert('网络异常或系统繁忙，保存欢迎公告失败。');
  } finally {
    busy.value = false;
  }
}

async function publishOasis(): Promise<void> {
  if (!agreementAccepted.value) return;
  const oasisId = getOasisId();
  if (!oasisId) {
    showAlert('部落校验失败，请返回基础信息重新保存。');
    return;
  }

  busy.value = true;
  try {

    if (isEditing.value) {
      window.location.href = `/rainbow/oasis/home?oasis_id=${encodeURIComponent(oasisId)}`;
      return;
    }
    const { data } = await oasisApi.markOasis(oasisId, OasisMark.PUBLISH);
    if (data.code !== 200) {
      showAlert(`发布部落失败：${data.message || '未知错误'}`);
      return;
    }

    window.location.href = `/rainbow/oasis/home?oasis_id=${encodeURIComponent(oasisId)}`;


  } catch (error) {
    console.error('发布部落失败:', error);
    showAlert('网络异常或系统繁忙，发布部落失败。');
  } finally {
    busy.value = false;
  }
}

function handleNext(): void {
  if (busy.value) return;
  switch (currentStep.value) {
    case 0:
      advanceTo(1);
      break;
    case 1:
      void saveBaseInfo();
      break;
    case 2:
    case 3:
      advanceTo(currentStep.value + 1);
      break;
    case 4:
      void saveAnnouncement();
      break;
    case 5:
      void publishOasis();
      break;
  }
}

function handleImageDrop(event: DragEvent, type: 'avatar' | 'poster'): void {
  event.preventDefault();
  const file = event.dataTransfer?.files[0];
  void uploadImage(file, type);
}

onMounted(() => {
  if (!announcementEditor.value) return;

  quill = new Quill(announcementEditor.value, {
    theme: 'snow',
    placeholder: '\n向新成员介绍你的部落…… \n\n你可以说明部落的创建初衷、主要内容，以及成员共同遵循的交流方式。清晰、真诚的表达更容易建立信任。',
    modules: {
      toolbar: toolbarOptions
    }
  });

  void loadExistingOasis();
});

onBeforeUnmount(() => {
  if (localAvatarUrl) URL.revokeObjectURL(localAvatarUrl);
  if (localPosterUrl) URL.revokeObjectURL(localPosterUrl);
});
</script>
<template>
  <section class="creator">
    <div class="steps">
      <nav class="step-list" aria-label="创建步骤">
        <button v-for="(label, index) in ['准备资料', '基础信息', '部落图标', '宣传海报', '欢迎公告', '协议确认']"
          :key="label" type="button" class="step" :class="{ active: currentStep === index, complete: currentStep > index }"
          :aria-current="currentStep === index ? 'step' : undefined" :disabled="index > currentStep || busy"
          @click="moveToStep(index)">
          <i>{{ currentStep > index ? '✓' : index + 1 }}</i><span>{{ label }}</span>
        </button>
      </nav>
    </div>

    <section class="content">
      <section class="screen preparation" :class="{ active: currentStep === 0 }" data-screen="0">
        <div>
          <div class="section-label"><b>00</b><em>准备资料</em></div>
          <h1>与粉丝、朋友分享精彩瞬间，共度美好时光</h1>
          <p class="intro">
            明确部落定位，完善基础资料，为成员建立一个开放、友好且具有共同价值的交流空间。
          </p>
          <div class="mood">
            <span>开放交流</span><span>尊重彼此</span><span>共同创造</span>
          </div>
        </div>
        <div class="requirements">
          <div class="heading">
            <span>开始之前</span>
            <p>请提前准备以下资料，以便顺利完成社区创建。</p>
          </div>
          <div class="requirement">
            <b>01</b>
            <div>
              <h3>宣传海报</h3>
              <p>用于呈现部落定位与视觉风格的主宣传图片。</p>
              <small>PNG / JPG · 最大 6MB · 最小 576 × 576px</small>
            </div>
          </div>
          <div class="requirement">
            <b>02</b>
            <div>
              <h3>基础信息</h3>
              <p>清晰的部落名称，以及准确、简洁的部落介绍。</p>
              <small>名称最多 80 字 · 简介最多 200 字</small>
            </div>
          </div>
          <div class="requirement">
            <b>03</b>
            <div>
              <h3>部落图标</h3>
              <p>凝聚部落信仰、准则的正方形图标。</p>
              <small>PNG / JPG · 最大 6MB · 最小 99 × 99px</small>
            </div>
          </div>
        </div>
      </section>

      <section class="screen basic-screen" :class="{ active: currentStep === 1 }" data-screen="1">
        <div class="overview">
          <div class="section-label"><b>01</b><em>基础信息</em></div>
          <h1>人、诗意的安居地</h1>
          <p class="intro">
            用一个名字和一段简介，讲清楚部落关注的内容，也让同频的人更容易找到这里。
          </p>
          <div class="identity-visual">
            <div class="orbit">
              <i class="orbit-line"></i>
              <b class="orbit-core" id="identityCore">{{ titleInitial }}</b>
              <span class="orbit-tag one">兴趣</span>
              <span class="orbit-tag two">故事</span>
              <span class="orbit-tag three">伙伴</span>
            </div>
          </div>
        </div>
        <form class="form" @submit.prevent="saveBaseInfo">
          <label>
            <span>部落名称</span>
            <input id="tribeName"  v-model="title" maxlength="80" placeholder="请输入部落名称" autocomplete="off"/>
            <small><span id="nameCount">{{ title.length }}</span>/80</small>
          </label>
          <label>
            <span>部落简介</span>
            <textarea id="tribeDescription" v-model="subTitle" maxlength="200" rows="5" placeholder="介绍部落的主题、内容与定位"/>
            <small><span id="descriptionCount">{{ subTitle.length }}</span>/200</small>
          </label>
          <p class="form-note">名称与简介在创建后仍可随时修改。</p>
        </form>
      </section>

      <section class="screen upload-screen" :class="{ active: currentStep === 2 }" data-screen="2">
        <div class="upload-copy">
          <div class="section-label violet"><b>02</b><em>部落图标</em></div>
          <h1>部落成员共同的信仰符号</h1>
          <p class="intro">
            图标会出现在部落列表、主页与分享内容中。选择简单、清晰，也最代表部落形象的设计。
          </p>
          <ul>
            <li>支持 PNG、JPG、JPEG</li>
            <li>文件大小不超过 6 MB</li>
            <li>至少 99 × 99 像素</li>
          </ul>
        </div>
        <button class="upload-zone" :class="{ 'has-image': avatarUrl }" data-upload="avatar" type="button"
          :disabled="busy" @click="avatarInput?.click()" @dragover.prevent @drop="handleImageDrop($event, 'avatar')">
          <input ref="avatarInput" type="file" accept="image/png,image/jpeg" @click.stop @change="handleImageInput($event, 'avatar')" />
          <img v-if="avatarUrl" :src="avatarUrl" alt="图标预览" />
          <span class="upload-empty">
            <i class="upload-icon">↥</i>
            <strong>点击上传图标</strong>
            <small>或拖拽文件到这里</small>
          </span>
        </button>
      </section>

      <section class="screen upload-screen" :class="{ active: currentStep === 3 }" data-screen="3">
        <div class="upload-copy">
          <div class="section-label coral"><b>03</b><em>宣传海报</em></div>
          <h1>用一张海报，传达个性与心声</h1>
          <p class="intro">不必说太多，用一张与部落气质相符的图片，传递部落的独特魅力。</p>
          <ul>
            <li>支持 PNG、JPG、JPEG</li>
            <li>文件大小不超过 6 MB</li>
            <li>至少 576 × 576 像素</li>
          </ul>
        </div>
        <button class="upload-zone" :class="{ 'has-image': posterUrl }" data-upload="poster" type="button"
          :disabled="busy" @click="posterInput?.click()" @dragover.prevent @drop="handleImageDrop($event, 'poster')">
          <input ref="posterInput" type="file" accept="image/png,image/jpeg" @click.stop @change="handleImageInput($event, 'poster')"/>
          <img v-if="posterUrl" :src="posterUrl" alt="海报预览" />
          <span class="upload-empty">
            <i class="upload-icon">↥</i>
            <strong>点击上传海报</strong>
            <small>或拖拽文件到这里</small>
          </span>
        </button>
      </section>

      <section class="screen editor-screen" :class="{ active: currentStep === 4 }" data-screen="4">
        <div class="editor-head">
          <div>
            <div class="section-label coral"><b>04</b><em>首页公告</em></div>
            <h1>写一封给新成员的欢迎信</h1>
          </div>
        </div>
        <div class="editor">
          <div id="announcement" ref="announcementEditor"></div>
        </div>
      </section>

      <section class="screen agreement-screen" :class="{ active: currentStep === 5 }" data-screen="5">
        <div class="agreement-document">
          <div class="heading">
            <div class="section-label cyan"><b>05</b><em>签署《君子协议》</em></div>
            <h1>在出发前，读完这份协议</h1>
            <p class="intro">这些约定帮助每一位成员安心、友好地参与部落活动。</p>
          </div>
          <ol>
            <li>
              与您访问或使用本网站相关的所有事项，应根据中华人民共和国法律解释、理解和管辖。
            </li>
            <li>
              使用本网站及其内容时应遵守国家法律法规与社会公共道德，不得传播违法及侵害他人权益的内容。
            </li>
            <li>
              网站运营方不对间接、附带、特殊或任何形式的惩罚性赔偿，以及利润、收入和数据损失承担责任。
            </li>
            <li>
              使用部落权益赞助、委托任务等共创功能时，相关收益应优先用于补偿共创者的奉献。
            </li>
          </ol>
          <label class="agree">
            <input id="agreementCheck" v-model="agreementAccepted" type="checkbox" />
            <span>我已阅读并同意以上条款</span>
          </label>
        </div>
      </section>

    </section>

    <footer  class="footer">
      <button class="previous" id="previousButton" type="button" :disabled="currentStep === 0 || busy"
        :style="{ visibility: currentStep === 0 ? 'hidden' : 'visible' }"
        @click="moveToStep(currentStep - 1)">‹　上一步</button>
      <button class="next" id="nextButton" type="button"
        :disabled="busy || (currentStep === 1 && (!title.trim() || !subTitle.trim())) || (currentStep === 5 && !agreementAccepted)"
        v-throttle-click="handleNext">
        {{ currentStep === 0 ? '开始创建　→' : currentStep === 5 ? (isEditing ? '同意并完成　→' : '同意并发布　→') : '继续　→' }}
      </button>
    </footer>
  </section>
</template>

<style scoped>
.creator {
  --rail: #08090d;
  --nav: #111313;
  --canvas: #181a1a;
  --line: #2d3030;
  --cyan: #2cc9bd;
  --coral: #ff7c66;
  --yellow: #f2d95c;
  --violet: #a78bfa;
}
* {
  box-sizing: border-box;
}
button,
input,
textarea {
  color: inherit;
  font: inherit;
}
button {
  cursor: pointer;
}
.creator {
  color: #f2f3f3;
  display: grid;
  grid-template-rows: 88px minmax(0, 1fr) 88px;
  min-width: 0;
  overflow: hidden;
  padding: 0 clamp(32px, 4vw, 72px);
  position: relative;
  height: 100%;
}
.creator::before {
  background: rgb(44 201 189 / 7%);
  border-radius: 50%;
  content: "";
  height: 340px;
  position: absolute;
  right: -170px;
  top: -180px;
  width: 340px;
}
.steps {
  align-items: center;
  border-bottom: 1px solid #232626;
  display: flex;
  justify-content: center;
  position: relative;
  z-index: 1;
}
.step-list {
  display: flex;
  justify-content: center;
  max-width: 720px;
  width: 100%;
}
.step {
  align-items: center;
  background: transparent;
  border: 0;
  color: #565c59;
  display: flex;
  flex: 1;
  font-size: 9px;
  gap: 7px;
  justify-content: center;
  max-width: 108px;
  padding: 12px 0;
  position: relative;
}
.step::before {
  background: #333736;
  content: "";
  height: 1px;
  left: calc(-50% + 36px);
  position: absolute;
  top: 50%;
  width: calc(100% - 74px);
}
.step:first-child::before {
  display: none;
}
.step i {
  align-items: center;
  background: var(--canvas);
  border: 1px solid #3c4140;
  border-radius: 50%;
  display: flex;
  flex: 0 0 auto;
  font-size: 8px;
  font-style: normal;
  height: 22px;
  justify-content: center;
  position: relative;
  width: 22px;
  z-index: 1;
}
.step.complete {
  color: #8c9491;
}
.step.complete::before,
.step.active::before {
  background: #387c76;
}
.step.complete i {
  background: #245e59;
  border-color: #367d76;
  color: #a9ebe5;
}
.step.active {
  color: #eef1ef;
}
.step.active i {
  background: var(--yellow);
  border-color: var(--yellow);
  color: #1a1c1b;
}
.content {
  align-items: center;
  display: grid;
  gap: clamp(48px, 7vw, 112px);
  grid-template-columns: minmax(320px, 0.8fr) minmax(460px, 1.2fr);
  min-height: 0;
  position: relative;
  z-index: 1;
}
.overview {
  max-width: 520px;
}
.section-label {
  align-items: center;
  display: inline-flex;
  gap: 10px;
}
.section-label b {
  align-items: center;
  background: var(--yellow);
  border-radius: 8px 4px 8px 4px;
  color: #252719;
  display: flex;
  font-size: 9px;
  height: 27px;
  justify-content: center;
  transform: rotate(-2deg);
  width: 27px;
}
.section-label em {
  color: #a1a6a4;
  font-size: 10px;
  font-style: normal;
}
.section-label.violet b {
  background: var(--violet);
  color: #211d32;
}
.section-label.coral b {
  background: #ff927f;
  color: #2b1d1a;
}
.section-label.cyan b {
  background: #70d9cf;
  color: #172725;
}
h1 {
  font-size: clamp(36px, 3.4vw, 54px);
  letter-spacing: -0.045em;
  line-height: 1.28;
  margin: 20px 0 14px;
}
.intro {
  color: #8f9395;
  font-size: 14px;
  line-height: 1.8;
  margin: 0;
}
.identity-visual {
  border-top: 1px solid #303433;
  margin-top: 32px;
  padding-top: 20px;
}
.orbit {
  height: 130px;
  position: relative;
  width: 250px;
}
.orbit-line {
  border: 1px solid #3c4240;
  border-radius: 50%;
  height: 94px;
  left: 27px;
  position: absolute;
  top: 17px;
  transform: rotate(-8deg);
  width: 188px;
}
.orbit-core {
  align-items: center;
  background: #202322;
  border: 2px solid #e9d35e;
  border-radius: 50%;
  box-shadow: 0 0 0 7px rgb(242 217 92 / 7%);
  color: #f0dc76;
  display: flex;
  font-size: 18px;
  height: 50px;
  justify-content: center;
  left: 97px;
  position: absolute;
  top: 40px;
  width: 50px;
}
.orbit-tag {
  align-items: center;
  background: #272a29;
  border: 1px solid #3a3e3d;
  color: #a8aeab;
  display: flex;
  font-size: 9px;
  height: 30px;
  justify-content: center;
  position: absolute;
  width: 46px;
}
.orbit-tag.one {
  left: 2px;
  top: 8px;
  transform: rotate(-5deg);
}
.orbit-tag.two {
  background: #342a2a;
  border-color: #513b38;
  color: #e5a094;
  right: 0;
  top: 20px;
  transform: rotate(4deg);
}
.orbit-tag.three {
  background: #282d35;
  border-color: #3b4353;
  bottom: 3px;
  color: #b1a5e5;
  left: 16px;
  transform: rotate(2deg);
}
.form {
  background: #141414;
  border: 1px solid #141414;
  max-width: 620px;
  padding: 32px;
  width: 100%;
  border-radius: 7px;
}
label {
  display: block;
  margin-bottom: 24px;
  position: relative;
}
label > span {
  display: block;
  font-size: 13px;
  font-weight: 600;
}
.basic-screen label > span{
  margin-bottom: 8px;
}
input,
textarea {
  background: #0f1111;
  border: 1px solid #303232;
  border-radius: 5px;
  color: white;
  font-size: 15px;
  outline: 0;
  padding: 15px 54px 15px 16px;
  resize: none;
  width: 100%;
}
input {
  height: 52px;
}
input:focus,
textarea:focus {
  border-color: #5865f2;
  box-shadow: 0 0 0 3px rgb(44 201 189 / 7%);
}
input::placeholder,
textarea::placeholder {
  color: #55595b;
}
label small {
  bottom: 13px;
  color: #595d5f;
  font-size: 10px;
  position: absolute;
  right: 14px;
}
.form-note {
  color: #686c6e;
  font-size: 11px;
  margin: -8px 0 0;
}
.footer {
  align-items: center;
  display: grid;
  grid-template-columns: 1fr 1fr;
  position: relative;
  z-index: 1;
}
.previous {
  align-items: center;
  background: transparent;
  border: 0;
  color: #949799;
  display: flex;
  font-size: 13px;
  gap: 6px;
  justify-self: start;
}
.next {
  align-items: center;
  background:
    linear-gradient(#080909, #080909) padding-box,
    linear-gradient(90deg, #60d8cd, #f0da61, #ff806e, #aa8ffa) border-box;
  border: 2px solid transparent;
  border-radius: 5px;
  display: flex;
  font-size: 13px;
  gap: 8px;
  height: 50px;
  justify-content: center;
  justify-self: end;
  min-width: 156px;
}
.next:hover {
  filter: brightness(1.15);
  transform: translateY(-2px);
}
.content {
  display: block;
}
.screen {
  display: none;
  height: 100%;
  min-height: 0;
}
.screen.active {
  animation: enter 0.28s ease both;
  display: grid;
}
@keyframes enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
.preparation {
  align-items: center;
  gap: clamp(48px, 7vw, 112px);
  grid-template-columns: minmax(340px, 0.85fr) minmax(440px, 1.15fr);
}
.preparation h1 {
  max-width: 600px;
}
.mood {
  display: flex;
  gap: 9px;
  margin-top: 24px;
}
.mood span {
  background: #242727;
  border: 1px solid #3b3f3e;
  color: #c4c8c6;
  font-size: 10px;
  padding: 8px 11px;
  transform: rotate(-2deg);
}
.mood span:nth-child(2) {
  color: #ff9a88;
  transform: rotate(2deg) translateY(-4px);
}
.requirements {
  border-top: 1px solid #3a3d3d;
}
.requirements .heading,
.requirement {
  border-bottom: 1px solid #2a2d2d;
  padding: 16px 0;
}
.requirements .heading span {
  font-size: 13px;
  font-weight: 600;
}
.requirements .heading p,
.requirement p,
.requirement small {
  color: #737976;
  font-size: 11px;
  margin: 6px 0 0;
}
.requirement {
  display: grid;
  gap: 16px;
  grid-template-columns: 30px 1fr;
}
.requirement > b {
  color: var(--cyan);
  font-size: 10px;
  padding-top: 5px;
}
.requirement:nth-child(3) > b {
  color: var(--coral);
}
.requirement:nth-child(4) > b {
  color: var(--yellow);
}
.requirement h3 {
  font-size: 16px;
  margin: 0;
}
.requirement small {
  display: block;
  color: #565c59;
}
.basic-screen,
.upload-screen {
  align-items: center;
  gap: clamp(48px, 7vw, 112px);
  grid-template-columns: minmax(320px, 0.8fr) minmax(460px, 1.2fr);
}
.upload-copy ul {
  color: #6f7572;
  font-size: 11px;
  line-height: 2;
  list-style: none;
  margin: 20px 0 0;
  padding: 0;
}
.upload-copy li::before {
  color: var(--coral);
  content: "—";
  margin-right: 8px;
}
.upload-zone {
  align-items: center;
  background:
    linear-gradient(90deg, #414343 50%, transparent 50%) top / 13px 1px repeat-x,
    linear-gradient(90deg, #414343 50%, transparent 50%) bottom / 13px 1px repeat-x,
    linear-gradient(#414343 50%, transparent 50%) left / 1px 13px repeat-y,
    linear-gradient(#414343 50%, transparent 50%) right / 1px 13px repeat-y,
    #141616;
  border: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 352px;
  overflow: hidden;
  position: relative;
  width: 100%;
  border-radius: 7px;
}
.upload-zone strong {
  font-size: 14px;
  margin-top: 14px;
}
.upload-zone small {
  color: #666c69;
  font-size: 10px;
  margin-top: 6px;
}
.upload-zone input {
  display: none;
}
.upload-zone img {
  display: none;
  height: 100%;
  inset: 0;
  object-fit: cover;
  position: absolute;
  width: 100%;
}
.upload-zone.has-image img {
  display: block;
}
.upload-zone.has-image .upload-empty {
  display: none;
}
.upload-empty {
  align-items: center;
  display: flex;
  flex-direction: column;
}
.upload-icon {
  align-items: center;
  background: #272929;
  border-radius: 50%;
  color: #74d7cf;
  display: flex;
  font-size: 25px;
  height: 64px;
  justify-content: center;
  width: 64px;
}
.editor-screen {
  grid-template-rows: auto minmax(0, 1fr);
  padding: 8px 0 16px;
}
.editor-head {
  align-items: end;
  display: flex;
  justify-content: space-between;
  padding-bottom: 16px;
}
.editor-head h1 {
  margin: 8px 0 0;
}
.agreement-screen {
  align-items: center;
  justify-content: center;
  padding: 16px 0;
}
.agreement-document {
  max-width: 760px;
  width: 100%;
}
.agreement-document .heading {
  border-bottom: 1px solid #353938;
  padding-bottom: 18px;
}
.agreement-document h1 {
  margin: 10px 0 6px;
}
.agreement-document ol {
  color: #a9aeac;
  font-size: 12px;
  line-height: 1.9;
  margin: 8px 0;
  max-height: 330px;
  overflow-y: auto;
  padding-left: 30px;
}
.agreement-document li {
  padding: 10px 0;
}
.agree {
  align-items: center;
  border-top: 1px solid #353938;
  display: flex;
  font-size: 12px;
  gap: 10px;
  margin: 0;
  padding-top: 16px;
}
.agree input {
  height: 18px;
  width: 18px;
}
.next:disabled {
  cursor: not-allowed;
  filter: grayscale(1);
  opacity: 0.35;
}
.success {
  align-items: center;
  justify-items: center;
  text-align: center;
}
.success-mark {
  align-items: center;
  background: #159f95;
  border-radius: 50%;
  display: flex;
  font-size: 30px;
  height: 86px;
  justify-content: center;
  width: 86px;
}
@media (max-width: 1399.98px) {
  .creator{
    height: calc(100dvh - 56px);
  }
  .preparation,
  .basic-screen,
  .upload-screen {
    gap: 24px;
    grid-template-columns: minmax(240px, .85fr) minmax(340px, 1.15fr);
  }
  h1{
    font-size: 32px;
  }
}
@media (max-width: 1100px) {

  .creator {
    padding-inline: 32px;
  }
  .content {
    gap: 40px;
  }
}
@media (max-width: 900px) {
  .content {
    overflow-y: auto;
    padding-block: 24px;
  }
  .preparation,
  .basic-screen,
  .upload-screen {
    grid-template-columns: 1fr;
    gap: 32px;
    overflow-y: auto;
    padding-block: 24px;
  }
  .overview,
  .form,
  .upload-zone {
    max-width: none;
  }
}
@media (max-width: 640px) {

  .rail {
    display: none;
  }
  .creator {
    grid-template-rows: 72px minmax(0, 1fr) 80px;
    padding-inline: 16px;
  }
  .step span {
    display: none;
  }
  .step::before {
    background: #333736;
    content: "";
    height: 1px;
    left: calc(-50% + 10px);
    position: absolute;
    top: 50%;
    width: calc(100% - 20px);
  }
  .content {
    gap: 24px;
  }
  .preparation,
  .basic-screen,
  .upload-screen {
    gap: 24px;
    padding-block: 24px;
  }
  h1 {
    font-size: 22px;
  }
  .identity-visual {
    margin-top: 24px;
    padding-top: 16px;
  }
  .form {
    padding: 20px;
  }
}
/* quill editor */
:deep(.ql-snow .ql-picker.ql-size .ql-picker-label::before),
:deep(.ql-snow .ql-picker.ql-size .ql-picker-item::before) {
  content: attr(data-value) !important;
}
:deep(.ql-container.ql-snow){
  height: calc(100% - 42px);
}
:deep(.ql-snow .ql-picker.ql-size) {
  width: 72px;
}
:deep(.ql-editor) {
  line-height: 2;
  min-height: 100%;
  color: #ccc;
}
:deep(.ql-snow .ql-tooltip) {
  left: -10px !important;
}
:deep(.ql-snow .ql-tooltip[data-mode="video"]::before) {
  content: "视频链接:";
}
:deep(.ql-snow .ql-tooltip.ql-editing a.ql-action::after) {
  content: "插入";
}
:deep(.ql-snow .ql-tooltip[data-mode="link"]::before) {
  content: "超链接:";
}
:deep(.ql-snow .ql-tooltip::before) {
  content: "超链接:";
}
:deep(.ql-snow .ql-tooltip a.ql-action::after) {
  content: "编辑";
}
:deep(.ql-snow .ql-tooltip a.ql-remove::before) {
  content: "移除";
}
:deep(.ql-toolbar.ql-snow) {
  border-color: #61666d;
}
:deep(.ql-container.ql-snow) {
  border-color: #61666d;
}

:deep(.ql-editor.ql-blank::before) {
  color: #ccc;
}

:deep([contenteditable="true"]) {
  caret-color: #fff;
}
:deep(.ql-toolbar.ql-snow .ql-picker.ql-expanded .ql-picker-label) {
  background-color: #2f2f2f;
  border: #61666D;
}
:deep(.ql-toolbar.ql-snow .ql-picker.ql-expanded .ql-picker-options) {
  background-color: #2f2f2f;
  border: #61666D;
}
:deep(.ql-snow .ql-editor .ql-code-block-container) {
  background-color: hsl(220 calc(1*6.522%) 18.039% /1);
}
:deep(.ql-toolbar.ql-snow){
  border-top-left-radius: 7px;
  border-top-right-radius: 7px;
}
:deep(.ql-container.ql-snow){
  border-bottom-left-radius: 7px;
  border-bottom-right-radius: 7px;
}

:deep(:is(
  .ql-snow.ql-toolbar button:hover,
  .ql-snow .ql-toolbar button:hover,
  .ql-snow.ql-toolbar button:focus,
  .ql-snow .ql-toolbar button:focus,
  .ql-snow.ql-toolbar button.ql-active,
  .ql-snow .ql-toolbar button.ql-active,
  .ql-snow.ql-toolbar .ql-picker-label:hover,
  .ql-snow .ql-toolbar .ql-picker-label:hover,
  .ql-snow.ql-toolbar .ql-picker-label.ql-active,
  .ql-snow .ql-toolbar .ql-picker-label.ql-active,
  .ql-snow.ql-toolbar .ql-picker-item:hover,
  .ql-snow .ql-toolbar .ql-picker-item:hover,
  .ql-snow.ql-toolbar .ql-picker-item.ql-selected,
  .ql-snow .ql-toolbar .ql-picker-item.ql-selected
))  {
  color: #fff;
}

:deep(
  :is(
  .ql-snow.ql-toolbar button:hover .ql-fill,
  .ql-snow .ql-toolbar button:hover .ql-fill,
  .ql-snow.ql-toolbar button:focus .ql-fill,
  .ql-snow .ql-toolbar button:focus .ql-fill,
  .ql-snow.ql-toolbar button.ql-active .ql-fill,
  .ql-snow .ql-toolbar button.ql-active .ql-fill,
  .ql-snow.ql-toolbar .ql-picker-label:hover .ql-fill,
  .ql-snow .ql-toolbar .ql-picker-label:hover .ql-fill,
  .ql-snow.ql-toolbar .ql-picker-label.ql-active .ql-fill,
  .ql-snow .ql-toolbar .ql-picker-label.ql-active .ql-fill,
  .ql-snow.ql-toolbar .ql-picker-item:hover .ql-fill,
  .ql-snow .ql-toolbar .ql-picker-item:hover .ql-fill,
  .ql-snow.ql-toolbar .ql-picker-item.ql-selected .ql-fill,
  .ql-snow .ql-toolbar .ql-picker-item.ql-selected .ql-fill,
  .ql-snow.ql-toolbar button:hover .ql-stroke.ql-fill,
  .ql-snow .ql-toolbar button:hover .ql-stroke.ql-fill,
  .ql-snow.ql-toolbar button:focus .ql-stroke.ql-fill,
  .ql-snow .ql-toolbar button:focus .ql-stroke.ql-fill,
  .ql-snow.ql-toolbar button.ql-active .ql-stroke.ql-fill,
  .ql-snow .ql-toolbar button.ql-active .ql-stroke.ql-fill,
  .ql-snow.ql-toolbar .ql-picker-label:hover .ql-stroke.ql-fill,
  .ql-snow .ql-toolbar .ql-picker-label:hover .ql-stroke.ql-fill,
  .ql-snow.ql-toolbar .ql-picker-label.ql-active .ql-stroke.ql-fill,
  .ql-snow .ql-toolbar .ql-picker-label.ql-active .ql-stroke.ql-fill,
  .ql-snow.ql-toolbar .ql-picker-item:hover .ql-stroke.ql-fill,
  .ql-snow .ql-toolbar .ql-picker-item:hover .ql-stroke.ql-fill,
  .ql-snow.ql-toolbar .ql-picker-item.ql-selected .ql-stroke.ql-fill,
  .ql-snow .ql-toolbar .ql-picker-item.ql-selected .ql-stroke.ql-fill
)){
  fill: #fff;
}

:deep(
  :is(
  .ql-snow.ql-toolbar button:hover .ql-stroke,
  .ql-snow .ql-toolbar button:hover .ql-stroke,
  .ql-snow.ql-toolbar button:focus .ql-stroke,
  .ql-snow .ql-toolbar button:focus .ql-stroke,
  .ql-snow.ql-toolbar button.ql-active .ql-stroke,
  .ql-snow .ql-toolbar button.ql-active .ql-stroke,
  .ql-snow.ql-toolbar .ql-picker-label:hover .ql-stroke,
  .ql-snow .ql-toolbar .ql-picker-label:hover .ql-stroke,
  .ql-snow.ql-toolbar .ql-picker-label.ql-active .ql-stroke,
  .ql-snow .ql-toolbar .ql-picker-label.ql-active .ql-stroke,
  .ql-snow.ql-toolbar .ql-picker-item:hover .ql-stroke,
  .ql-snow .ql-toolbar .ql-picker-item:hover .ql-stroke,
  .ql-snow.ql-toolbar .ql-picker-item.ql-selected .ql-stroke,
  .ql-snow .ql-toolbar .ql-picker-item.ql-selected .ql-stroke,
  .ql-snow.ql-toolbar button:hover .ql-stroke-miter,
  .ql-snow .ql-toolbar button:hover .ql-stroke-miter,
  .ql-snow.ql-toolbar button:focus .ql-stroke-miter,
  .ql-snow .ql-toolbar button:focus .ql-stroke-miter,
  .ql-snow.ql-toolbar button.ql-active .ql-stroke-miter,
  .ql-snow .ql-toolbar button.ql-active .ql-stroke-miter,
  .ql-snow.ql-toolbar .ql-picker-label:hover .ql-stroke-miter,
  .ql-snow .ql-toolbar .ql-picker-label:hover .ql-stroke-miter,
  .ql-snow.ql-toolbar .ql-picker-label.ql-active .ql-stroke-miter,
  .ql-snow .ql-toolbar .ql-picker-label.ql-active .ql-stroke-miter,
  .ql-snow.ql-toolbar .ql-picker-item:hover .ql-stroke-miter,
  .ql-snow .ql-toolbar .ql-picker-item:hover .ql-stroke-miter,
  .ql-snow.ql-toolbar .ql-picker-item.ql-selected .ql-stroke-miter,
  .ql-snow .ql-toolbar .ql-picker-item.ql-selected .ql-stroke-miter
)) {
  stroke: #fff;
}
</style>
