import { computed, reactive, ref, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { CodeMappingTypeEnum } from '../constants/tm.constant';
import { getReportErrorMessage, reportApi, type ReportIssue } from '../api/report.api';
import { useAlert } from './useAlert';

interface UseReportOptions {
  scene: MaybeRefOrGetter<string>;
  sceneUrl: MaybeRefOrGetter<string>;
  reportFileInput: Ref<HTMLInputElement | null>;
  codeType?: MaybeRefOrGetter<string>;
  successMessage?: MaybeRefOrGetter<string>;
}

const DEFAULT_SUCCESS_MESSAGE = '举报/投诉记录已追加到档案库，可通过【个人中心】-【争端解决】了解最新的处理情况';

export function useReport({
  scene,
  sceneUrl,
  reportFileInput,
  codeType = CodeMappingTypeEnum.REPORTISSUE,
  successMessage = DEFAULT_SUCCESS_MESSAGE,
}: UseReportOptions) {
  const { showAlert } = useAlert();
  const reportOptions = ref<ReportIssue[]>([]);
  const isLoadingOptions = ref(false);
  const isSubmitting = ref(false);
  const reportForm = reactive({ fraudType: '', caseDesc: '' });

  const isValid = computed(() => Boolean(reportForm.fraudType && reportForm.caseDesc.trim()));
  let latestReqId = 0;

  function reset(): void {
    latestReqId += 1; // 自动作废正在路上的旧请求
    isLoadingOptions.value = false;
    reportForm.fraudType = '';
    reportForm.caseDesc = '';
    if (reportFileInput.value) reportFileInput.value.value = '';
  }

  async function loadIssueTypes(): Promise<void> {
    if (reportOptions.value.length > 0) return; // 已加载过直接复用，免去重复请求

    const reqId = ++latestReqId;
    isLoadingOptions.value = true;
    try {
      const resolvedCodeType = toValue(codeType) || CodeMappingTypeEnum.REPORTISSUE;
      const { data } = await reportApi.fetchIssueTypes(resolvedCodeType);
      if (reqId !== latestReqId) return;
      if (data.code !== 200 || !data.codes) throw new Error(data.message || '加载失败');
      reportOptions.value = data.codes.records || [];
    } catch (error) {
      if (reqId === latestReqId) {
        await showAlert(`举报类型加载失败：${getReportErrorMessage(error)}`);
      }
    } finally {
      if (reqId === latestReqId) isLoadingOptions.value = false;
    }
  }

  async function submit(): Promise<boolean> {
    if (!isValid.value || isSubmitting.value) return false;

    isSubmitting.value = true;
    try {
      const formData = new FormData();
      const material = reportFileInput.value?.files?.[0];
      if (material) formData.append('material', material);
      formData.append('fraudType', reportForm.fraudType);
      formData.append('scene', toValue(scene));
      formData.append('sceneUrl', toValue(sceneUrl));
      formData.append('caseDesc', reportForm.caseDesc);

      const { data } = await reportApi.submit(formData);
      if (data.code !== 200) {
        await showAlert(`操作失败：${data.message || '请稍后重试。'}`);
        return false;
      }

      await showAlert(toValue(successMessage) || DEFAULT_SUCCESS_MESSAGE);

      return true; 
    } catch (error) {
      await showAlert(`操作失败：${getReportErrorMessage(error)}`);
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  return { reportOptions, isLoadingOptions, isSubmitting, reportForm, isValid, reset, loadIssueTypes, submit };
}
