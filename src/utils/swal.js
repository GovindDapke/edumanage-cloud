/**
 * TrueElements-style Zero-dependency SweetAlert (Swal) Utility
 */

function ensureSwalStyles() {
  if (document.getElementById('erp-swal-styles')) return;

  const style = document.createElement('style');
  style.id = 'erp-swal-styles';
  style.innerHTML = `
    .erp-swal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999999;
      padding: 16px;
    }
    .erp-swal-modal {
      background: #ffffff;
      border-radius: 16px;
      width: 100%;
      max-width: 440px;
      padding: 32px 28px 24px;
      text-align: center;
      box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25), 0 0 0 1px rgba(226, 232, 240, 0.8);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .erp-swal-icon-wrap {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .erp-swal-icon-success { border: 3px solid #10b981; background: #ecfdf5; color: #10b981; }
    .erp-swal-icon-error { border: 3px solid #ef4444; background: #fef2f2; color: #ef4444; }
    .erp-swal-icon-warning { border: 3px solid #f59e0b; background: #fffbeb; color: #f59e0b; }
    .erp-swal-icon-info { border: 3px solid #0284c7; background: #f0f9ff; color: #0284c7; }
    .erp-swal-title { font-size: 19px; font-weight: 700; color: #0f172a; margin: 0 0 10px; }
    .erp-swal-text { font-size: 14px; color: #64748b; margin: 0 0 24px; line-height: 1.5; }
    .erp-swal-actions { display: flex; align-items: center; justify-content: center; gap: 12px; }
    .erp-swal-btn {
      padding: 10px 24px;
      border-radius: 8px;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      min-width: 110px;
    }
    .erp-swal-btn-success { background: #10b981; color: #ffffff; }
    .erp-swal-btn-error { background: #ef4444; color: #ffffff; }
    .erp-swal-btn-cancel { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
    .erp-swal-toast-container {
      position: fixed;
      top: 24px;
      right: 24px;
      z-index: 9999999;
      display: flex;
      flex-direction: column;
      gap: 12px;
      pointer-events: none;
    }
    .erp-swal-toast {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 16px 20px;
      border-radius: 12px;
      background: #ffffff;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12);
      border: 1px solid #f3f4f6;
      min-width: 290px;
      max-width: 380px;
    }
    .erp-toast-circle-icon {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
    }
    .erp-toast-circle-error { background: #ef4444; }
    .erp-toast-circle-success { background: #10b981; }
    .erp-toast-content { flex: 1; min-width: 0; }
    .erp-toast-title { font-size: 14px; font-weight: 600; color: #1f2937; margin: 0 0 3px; }
    .erp-toast-subtitle { font-size: 12.5px; color: #6b7280; margin: 0; }
    .erp-toast-close-btn { background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 15px; }
  `;
  document.head.appendChild(style);
}

const successIconSvg = `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
const errorIconSvg = `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
const warningIconSvg = `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
const infoIconSvg = `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;

const Swal = {
  fire: (options = {}) => {
    ensureSwalStyles();
    const config = typeof options === 'string' ? { title: options } : { ...options };
    const {
      title = '',
      text = '',
      icon = 'info',
      confirmButtonText = 'OK',
      showCancelButton = false,
      cancelButtonText = 'Cancel',
      confirmButtonColor,
      timer = null,
    } = config;

    return new Promise((resolve) => {
      const existing = document.querySelector('.erp-swal-overlay');
      if (existing) existing.remove();

      let iconHtml = infoIconSvg;
      let iconClass = 'erp-swal-icon-info';
      let defaultBtnClass = 'erp-swal-btn-success';

      if (icon === 'success') {
        iconHtml = successIconSvg;
        iconClass = 'erp-swal-icon-success';
      } else if (icon === 'error') {
        iconHtml = errorIconSvg;
        iconClass = 'erp-swal-icon-error';
        defaultBtnClass = 'erp-swal-btn-error';
      } else if (icon === 'warning') {
        iconHtml = warningIconSvg;
        iconClass = 'erp-swal-icon-warning';
        defaultBtnClass = 'erp-swal-btn-error';
      }

      const overlay = document.createElement('div');
      overlay.className = 'erp-swal-overlay';
      overlay.innerHTML = `
        <div class="erp-swal-modal" role="dialog" aria-modal="true">
          <div class="erp-swal-icon-wrap ${iconClass}">${iconHtml}</div>
          ${title ? `<h3 class="erp-swal-title">${title}</h3>` : ''}
          ${text ? `<p class="erp-swal-text">${text}</p>` : ''}
          <div class="erp-swal-actions">
            ${showCancelButton ? `<button type="button" class="erp-swal-btn erp-swal-btn-cancel" id="erp-swal-cancel-btn">${cancelButtonText}</button>` : ''}
            <button type="button" class="erp-swal-btn ${defaultBtnClass}" id="erp-swal-confirm-btn" ${confirmButtonColor ? `style="background: ${confirmButtonColor};"` : ''}>${confirmButtonText}</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      let timerId = null;
      const cleanup = (isConfirmed = false) => {
        if (timerId) clearTimeout(timerId);
        overlay.remove();
        resolve({ isConfirmed, isDismissed: !isConfirmed });
      };

      overlay.querySelector('#erp-swal-confirm-btn').onclick = () => cleanup(true);
      const cancelBtn = overlay.querySelector('#erp-swal-cancel-btn');
      if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
      if (timer && timer > 0) timerId = setTimeout(() => cleanup(true), timer);
    });
  },
  success: (title, text = '') => Swal.fire({ title, text, icon: 'success', confirmButtonText: 'OK' }),
  error: (title, text = '') => Swal.fire({ title, text, icon: 'error', confirmButtonText: 'Dismiss' }),
  confirm: (title, text = '', confirmButtonText = 'Confirm', cancelButtonText = 'Cancel') =>
    Swal.fire({ title, text, icon: 'warning', showCancelButton: true, confirmButtonText, cancelButtonText }),
  toast: (titleText, subText = '', toastType = 'success', duration = 3500) => {
    ensureSwalStyles();
    let container = document.querySelector('.erp-swal-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'erp-swal-toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'erp-swal-toast';
    const isError = toastType === 'error' || toastType === 'warning';
    toast.innerHTML = `
      <div class="erp-toast-circle-icon ${isError ? 'erp-toast-circle-error' : 'erp-toast-circle-success'}">${isError ? '✕' : '✓'}</div>
      <div class="erp-toast-content">
        <div class="erp-toast-title">${titleText}</div>
        ${subText ? `<div class="erp-toast-subtitle">${subText}</div>` : ''}
      </div>
      <button type="button" class="erp-toast-close-btn" aria-label="Close">✕</button>
    `;
    container.appendChild(toast);
    const dismiss = () => toast.remove();
    toast.querySelector('.erp-toast-close-btn').onclick = dismiss;
    setTimeout(dismiss, duration);
  },
};

export default Swal;

export const showSuccess = (title, text = '') => Swal.success(title, text);
export const showError = (title, text = '') => Swal.error(title, text);
export const showWarning = (title, text = '') => Swal.fire({ title, text, icon: 'warning' });
export const confirmAction = async ({
  title = 'Are you sure?',
  text = 'Please confirm this action.',
  confirmButtonText = 'Yes, continue',
  confirmButtonColor,
} = {}) => {
  const res = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: 'Cancel',
    confirmButtonColor,
  });
  return res.isConfirmed;
};
export const showToast = (title, icon = 'success', subtitle = '') =>
  Swal.toast(title, subtitle, icon);

export const confirmPinDelete = async (
  title = 'PIN Verification Required',
  expectedPin = '1234'
) => {
  if (typeof window === 'undefined') return false;
  const entered = window.prompt(`${title}\n\nEnter Delete Security PIN (default: ${expectedPin}) to move item to 15-Day Recycle Bin:`);
  if (entered === null) return false;
  if (entered.trim() !== String(expectedPin)) {
    Swal.error('Invalid Delete PIN', 'Deletion blocked. Enter the valid security PIN.');
    return false;
  }
  return confirmAction({
    title: 'Move to 15-Day Recycle Bin?',
    text: 'This item can be restored within 15 days from the Audit & Recycle Bin module.',
    confirmButtonText: 'Yes, Move to Bin',
    confirmButtonColor: '#ef4444',
  });
};
