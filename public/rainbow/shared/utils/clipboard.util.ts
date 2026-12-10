/**
 * 复制文本到剪贴板（兼容现代 Clipboard API 与非 HTTPS 降级方案）
 * @returns 是否复制成功
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  //  现代浏览器且处于安全上下文 (HTTPS / localhost)
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 若权限被拒，继续走下方降级方案
    }
  }

  //  降级方案：创建隐藏 textarea 执行 execCommand
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.top = '-9999px';
  textArea.style.left = '-9999px';
  textArea.style.opacity = '0';
  textArea.setAttribute('readonly', '');

  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();

  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  } finally {
    textArea.remove();
  }

  return success;
}
