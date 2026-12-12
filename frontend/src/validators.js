const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{9,20}$/;

export const PRESET_PET_PHOTOS = [
  { label: 'Dog (Biscuit)', url: '/pets/biscuit.webp' },
  { label: 'Cat (Mochi)', url: '/pets/mochi.webp' },
  { label: 'Rabbit (Clover)', url: '/pets/clover.webp' },
  { label: 'Bird (Pip)', url: '/pets/pip.webp' },
  { label: 'Hamster (Peanut)', url: '/pets/peanut.webp' },
  { label: 'Tortoise (Pebble)', url: '/pets/pebble.webp' },
];

export function validatePet({ name, description, imageUrl }, isVi = true) {
  const n = (name || '').trim();
  if (n.length < 2 || n.length > 80) {
    return isVi ? 'Tên thú nuôi phải từ 2 đến 80 ký tự.' : 'Pet name must be between 2 and 80 characters.';
  }
  if ((description || '').length > 2000) {
    return isVi ? 'Mô tả không được vượt quá 2000 ký tự.' : 'Description must be under 2000 characters.';
  }
  const img = (imageUrl || '').trim();
  if (img && !img.startsWith('/') && !img.startsWith('http://') && !img.startsWith('https://') && !img.startsWith('data:image/')) {
    return isVi ? 'Đường dẫn ảnh không hợp lệ (dùng ảnh có sẵn, tải ảnh từ máy hoặc link http/https).' : 'Invalid image URL (use preset, file upload, or http/https link).';
  }
  return null;
}

export function validateRescueReport({ description, location }, isVi = true) {
  if ((description || '').trim().length < 3) {
    return isVi ? 'Mô tả thú cưng cần cứu hộ phải ít nhất 3 ký tự.' : 'Description must be at least 3 characters.';
  }
  if ((location || '').trim().length < 2) {
    return isVi ? 'Vui lòng nhập hoặc ghim vị trí cứu hộ hợp lệ.' : 'Please enter or pin a valid rescue location.';
  }
  return null;
}

export function validateTeam({ name, contact }, isVi = true) {
  const n = (name || '').trim();
  if (n.length < 2 || n.length > 100) {
    return isVi ? 'Tên đội cứu hộ phải từ 2 đến 100 ký tự.' : 'Team name must be 2–100 characters.';
  }
  const c = (contact || '').trim();
  if (c && !PHONE_RE.test(c)) {
    return isVi ? 'Số điện thoại liên hệ không hợp lệ (9–20 chữ số).' : 'Invalid contact phone number (9–20 digits).';
  }
  return null;
}

export function validateAdopter({ fullName, email, phone }, isVi = true) {
  const fn = (fullName || '').trim();
  if (fn.length < 2 || fn.length > 100) {
    return isVi ? 'Họ và tên phải từ 2 đến 100 ký tự.' : 'Full name must be 2–100 characters.';
  }
  const em = (email || '').trim();
  if (!EMAIL_RE.test(em)) {
    return isVi ? 'Địa chỉ email không đúng định dạng.' : 'Please enter a valid email address.';
  }
  const ph = (phone || '').trim();
  if (!PHONE_RE.test(ph)) {
    return isVi ? 'Số điện thoại không hợp lệ (cần 9–20 chữ số).' : 'Phone number must contain 9–20 valid characters.';
  }
  return null;
}

export function readAndCompressImage(file, isVi = true) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error(isVi ? 'Vui lòng chọn tệp hình ảnh (.jpg, .png, .webp).' : 'Please select an image file (.jpg, .png, .webp).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error(isVi ? 'Ảnh quá lớn (tối đa 5 MB).' : 'Image file must be under 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(isVi ? 'Không đọc được tệp ảnh.' : 'Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(isVi ? 'Tệp ảnh bị lỗi.' : 'Invalid image file.'));
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
