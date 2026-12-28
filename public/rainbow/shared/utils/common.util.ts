  export function getQueryVariable(variable: string): string | null {
    const url = new URL(window.location.href);
    return url.searchParams.get(variable);
  }
  
  export function getDaysBetween(date1: string, date2: string): number {
    const myDate1 = Date.parse(date1);
    const myDate2 = Date.parse(date2);
    const diffDate = Math.abs(myDate1 - myDate2);
    return Math.floor(diffDate / (1000 * 3600 * 24));
  }
  
  export function getSecondsBetween(date1: number | Date, date2: number | Date): number {
    const t1 = date1 instanceof Date ? date1.getTime() : date1;
    const t2 = date2 instanceof Date ? date2.getTime() : date2;
    return Math.round(t1 - t2) / 1000;
  }
  
  export function parseIpLocationCityInfo(cityInfo?: string | null): string {
    if (!cityInfo) return '未知';
    const cityList = cityInfo.split('|');
    const country = cityList[0];
  
    if (country === '中国') {
      cityList.pop();
      return cityList[cityList.length - 1] || '未知';
    }
    return country && country !== '0' ? country : '未知';
  }
  
  function transformInputAsNumber(val: number, min: number, max: number): number | string {
    const normalized = val ? (val === 0 ? 0 : val) : val;
    if (!Number.isNaN(min) && normalized < min) return '';
    if (!Number.isNaN(max) && normalized > max) return max;
    return normalized;
  }
  
  function transformInputNumberDecimal(val: string, maxStr: string): string | number {
    const max = Number(maxStr);
    if (val && !Number.isNaN(max) && Number(val) > max) return max;
    return val.endsWith('.') || !val || val.endsWith('.0') ? val : Number(val);
  }
  
  function transformInputNumberRangeDecimal(val: string, min: number, max: number): string | number {
    if (!Number.isNaN(min) && Number(val) < min) return '';
    if (!Number.isNaN(max) && Number(val) > max) return max;
    return val.endsWith('.') || !val || val.endsWith('.0') ? val : Number(val);
  }
  
  export function transformInputNumberAsPositive(e: Event): void {
    const target = e.target as HTMLInputElement;
    const inputEvent = e as InputEvent;
    if (target.value === '') {
      target.value = '';
      return;
    }
  
    const val = Number(target.value.replace(/^(0+)|[^\d]+/g, ''));
    const min = Number(target.min);
    const max = Number(target.max);
    target.value = String(transformInputAsNumber(val, min, max));
  
    const firstCodeIsZero = inputEvent.data === '0' && !target.value;
    const supportCodes = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const needUpdate =
      firstCodeIsZero ||
      val !== Number(target.value) ||
      (Boolean(inputEvent.data) && !supportCodes.includes(inputEvent.data!));
  
    if (needUpdate && e.currentTarget) {
      e.currentTarget.dispatchEvent(new Event('input'));
    }
  }
  
  export function transformInputNumberAsPositiveDecimal(e: Event): void {
    const target = e.target as HTMLInputElement;
    const inputEvent = e as InputEvent;
    const match = target.value.match(/\d+(\.\d{0,2})?/);
    const val = match ? match[0] : '';
  
    target.value = String(transformInputNumberDecimal(val, target.max));
    const firstCodeIsZero = inputEvent.data === '0' && !target.value;
    const supportCodes = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'];
    const inputCodeValid = Boolean(inputEvent.data) && !supportCodes.includes(inputEvent.data!);
    const needUpdate = firstCodeIsZero || Number(val) !== Number(target.value) || inputCodeValid;
  
    if (needUpdate && e.currentTarget) {
      e.currentTarget.dispatchEvent(new Event('input'));
    }
  }
  
  export function transformInputNumberAsRangePositiveDecimal(e: Event): void {
    const target = e.target as HTMLInputElement;
    const inputEvent = e as InputEvent;
    const rawVal = target.value;
    const match = rawVal.match(/\d+(\.\d{0,2})?/);
    const val = match ? match[0] : '';
    const valChanged = rawVal !== val;
  
    const min = Number(target.min);
    const max = Number(target.max);
    target.value = String(transformInputNumberRangeDecimal(val, min, max));
  
    const firstCodeIsZero = inputEvent.data === '0' && !target.value;
    const supportCodes = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'];
    const inputCodeValid = Boolean(inputEvent.data) && !supportCodes.includes(inputEvent.data!);
    const isDoubleDotHandle = val.includes('.') && inputEvent.data === '.';
    const needUpdate =
      firstCodeIsZero ||
      valChanged ||
      Number(val) !== Number(target.value) ||
      inputCodeValid ||
      isDoubleDotHandle;
  
    if (needUpdate && e.currentTarget) {
      e.currentTarget.dispatchEvent(new Event('input'));
    }
  }

  export function formatCmpctNumber(num: number): string {
    const formatter = new Intl.NumberFormat('zh-CN', {
      notation: 'compact',
      compactDisplay: 'short'
    });
    return formatter.format(num);
  }
  
  export function Ftime(timespan: number): string {
    const now = Date.now();
    const milliseconds = now / 1000 - timespan;
  
    if (milliseconds <= 60) return '刚刚';
    if (milliseconds <= 3600) return Math.ceil(milliseconds / 60) + ' 分钟前';
    if (milliseconds <= 86400) return Math.ceil(milliseconds / 3600) + ' 小时前';
    if (milliseconds <= 2592000) return Math.ceil(milliseconds / 86400) + ' 天前';
    if (milliseconds <= 31104000) return Math.ceil(milliseconds / 2592000) + ' 个月前';
    return Math.ceil(milliseconds / 31104000) + ' 年前';
  }
  
  export function netAge(timespan: number): string {
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timespan;
  
    if (diff < 60) return '刚刚';
  
    const units = [
      { label: '分钟', seconds: 60 },
      { label: '小时', seconds: 3600 },
      { label: '天', seconds: 86400 },
      { label: '个月', seconds: 2592000 },
      { label: '年', seconds: 31104000 }
    ];
  
    for (let i = units.length - 1; i >= 0; i--) {
      if (diff >= units[i].seconds) {
        const value = Math.floor(diff / units[i].seconds);
        return `${value} ${units[i].label}`;
      }
    }
    return '未知';
  }
  
  const isValidUrl = (urlString: string): boolean => {
    try {
      const url = new URL(urlString);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  };
  
  export function isValidHttpUrl(urlString: string): boolean {
    let valid = isValidUrl(urlString);
    if (!valid && urlString.includes('.') && !urlString.endsWith('.')) {
      valid = true;
    }
    return valid;
  }
  
  export function isValidHttpUrlNeedScheme(urlString: string): boolean {
    if (urlString.startsWith('http://') || urlString.startsWith('https://')) {
      return isValidHttpUrl(urlString);
    }
    return false;
  }
  
  export function validateEmailOrPhoneInput(input: string): boolean {
    const combinedRegex = /^([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}|1[3-9]\d{9})$/;
    return combinedRegex.test(input);
  }
  
  const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  export function renderDateInChina(dateStr: string, daysOffset: number = 0): string {

    if (!dateStr) return '';
    const timestamp = Date.parse(dateStr);
    if (Number.isNaN(timestamp)) return '';
  
    const offsetDays = Number.isFinite(daysOffset) ? Math.trunc(daysOffset) : 0;

    const targetDate = new Date(timestamp + offsetDays * MS_PER_DAY);

    return dateFormatter.format(targetDate);
  }

  export function formatAmount(val: number | string | null | undefined): string {
    if (val === null || val === undefined || val === '') return '0';
    const num = Number(val);
    if (Number.isNaN(num)) return String(val);
    // Number 转换会自动去掉 .00 以及末尾多余的 0（如 1.00 -> "1", 19.90 -> "19.9", 19.99 -> "19.99"）
    return String(num);
  }
  
  export function renderDateToDayInChina(dateStr: string | number | Date): string {
    if (!dateStr) return '';
    const targetDate = new Date(dateStr);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth() + 1;
    const day = targetDate.getDate();
    return `${year}年${month}月${day}日`;
  }
  
  export function getDayName(d: string | number | Date): string {
    const now = new Date();
    const td = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const raw = new Date(d);
    const od = new Date(raw.getFullYear(), raw.getMonth(), raw.getDate()).getTime();
    const xc = (od - td) / 86400000;
  
    if (xc < -2) return `${-xc}天前`;
    if (xc < -1) return '前天';
    if (xc < 0) return '昨天';
    if (xc === 0) return '今天';
    if (xc < 2) return '明天';
    if (xc < 3) return '后天';
    return `${xc}天后`;
  }
  
  export function formatTime(date: string): string | undefined {
    if (!date) return undefined;
    const diff = Date.now() - new Date(date).getTime();
  
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
  
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;
  
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}天前`;
  
    return renderDateToDayInChina(date);
  }
  
  export function getFileIcon(fileName: string): string {
    if (!fileName) return 'fas fa-file';
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
  
    if (['doc', 'docx'].includes(ext)) return 'fas fa-file-word';
    if (['xls', 'xlsx'].includes(ext)) return 'fas fa-file-excel';
    if (['ppt', 'pptx'].includes(ext)) return 'fas fa-file-powerpoint';
    if (['pdf'].includes(ext)) return 'fas fa-file-pdf';
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'fas fa-file-archive';
    if (['js', 'ts', 'jsx', 'tsx', 'html', 'css', 'scss', 'json', 'xml', 'py', 'java', 'cpp', 'c', 'h'].includes(ext)) {
      return 'fas fa-file-code';
    }
    if (['mp3', 'wav', 'ogg', 'flac', 'm4a'].includes(ext)) return 'fas fa-file-audio';
    if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv'].includes(ext)) return 'fas fa-file-video';
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'].includes(ext)) return 'fas fa-file-image';
    if (['txt', 'md', 'log'].includes(ext)) return 'fas fa-file-alt';
    return 'fas fa-file';
  }
  
  export function formatFileSize(bytes: number): string | undefined {
    if (bytes === undefined || bytes === null) return undefined;
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }
  
  export function formatNumber(num: number | string): string | undefined {
    if (num === '0' || num === 0) return '0';
    if (!num) return undefined;
    const n = Number(num);
    if (n >= 1000000) {
      return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M+';
    }
    if (n >= 1000) {
      return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K+';
    }
    return n.toString();
  }
  
  export function replaceBlvBiToMeSuffix(text: string): string {
    if (typeof text !== 'string') return text;
    return text.replace(/@blv\.bi$/, '@blv.me');
  }
  
  export function transformInputText(e: Event): void {
    const target = e.target as HTMLInputElement;
    const val = target.value.replace(/[^a-zA-Z0-9_]/g, '');
    if (val !== target.value) {
      target.value = val;
      if (e.currentTarget) {
        e.currentTarget.dispatchEvent(new Event('input'));
      }
    }
  }
  