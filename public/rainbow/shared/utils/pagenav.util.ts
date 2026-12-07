  export function go(url: string): void {
    window.location.href = url;
  }
  
  export function goLoginPage(): void {
    go('/login');
  }
  
  export function goHome(): void {
    go('/');
  }
  
  export function goWelcome(): void {
    go('/index');
  }
  
  export function goError(): void {
    go('/404');
  }
  
  export function goErrorByReplace(): void {
    window.location.replace('/404');
  }
  
  export function goStudioStore(): void {
    go('/estudio/studio-gig-store');
  }
  
  export function goStudioVirtualProductStore(): void {
    go('/estudio/studio-virtual-store');
  }
  
  export function refresh(): void {
    window.location.reload();
  }
  
  export function goBackAndReload(): void {
    window.location.href = document.referrer || '/';
  }
  
  export function nextPageWhenLoginSuccess(): void {
    const authKeywords = ['password-reset', 'login', 'signup', 'login.html', 'signup.html'];
    const isAuthPage = authKeywords.some((keyword) => document.referrer.includes(keyword));
    if (isAuthPage) {
      goHome();
    } else {
      goBackAndReload();
    }
  }
  
  export function nextPageWhenWxLoginSuccess(): void {
    const authKeywords = ['login', 'signup', 'login.html', 'signup.html'];
    const isAuthPage = authKeywords.some((keyword) => document.referrer.includes(keyword));
    if (isAuthPage) {
      goHome();
    } else {
      goBackAndReload();
    }
  }
  