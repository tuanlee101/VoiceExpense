/**
 * Vietnamese Transaction Parser
 * Parses natural language voice input into structured transaction data.
 *
 * Examples:
 * - "Vừa chi 50k mua cà phê sáng" -> { type: 'expense', amount: 50000, category: 'an-uong', note: 'mua cà phê sáng' }
 * - "Thu 15 triệu tiền lương"     -> { type: 'income', amount: 15000000, category: 'luong', note: 'tiền lương' }
 * - "Mất 200k đi ăn trưa"          -> { type: 'expense', amount: 200000, category: 'an-uong', note: 'đi ăn trưa' }
 */

// Keyword scores for category detection
const CATEGORY_KEYWORDS = {
  'an-uong': [
    'ăn', 'uống', 'cà phê', 'trà sữa', 'ăn trưa', 'ăn sáng', 'ăn tối',
    'cơm', 'phở', 'bánh', 'nước', 'đồ uống', 'thức ăn', 'lẩu', 'nướng',
    'grab food', 'food', 'đi ăn', 'mua đồ ăn', 'order',
  ],
  'di-lai': [
    'xe', 'bus', 'xe bus', 'xe ôm', 'taxi', 'grab', 'xăng', 'đổ xăng',
    'vé xe', 'tàu', 'máy bay', 'đi lại', 'di chuyển', 'bến xe',
    'grab car', 'grab bike', 'xem',
  ],
  'mua-sam': [
    'mua', 'sắm', 'mua sắm', 'quần áo', 'giày', 'túi', 'shop',
    'siêu thị', 'chợ', 'tạp hóa', 'online', 'shopping',
  ],
  'giai-tri': [
    'phim', 'xem phim', 'ca nhạc', 'concert', 'game', 'nạp game',
    'netflix', 'spotify', 'giải trí', 'karaoke', 'bar', 'pub',
    'đi chơi', 'du lịch', 'xem',
  ],
  'hoa-don': [
    'hóa đơn', 'tiền điện', 'tiền nước', 'tiền nhà', 'thuê nhà',
    'internet', 'wifi', 'điện thoại', 'đóng tiền', 'học phí',
  ],
  'suc-khoe': [
    'thuốc', 'bệnh viện', 'khám', 'bác sĩ', 'sức khỏe', 'tập gym',
    'yoga', 'vitamin', 'thuốc men',
  ],
  'giao-duc': [
    'học', 'học phí', 'sách', 'giáo dục', 'khóa học', 'trung tâm',
    'học thêm', 'lớp học', 'tài liệu',
  ],
  'luong': [
    'lương', 'thu nhập', 'lãnh lương', 'nhận lương',
  ],
};

const INCOME_KEYWORDS = ['thu', 'nhận', 'lương', 'thu nhập', 'lãnh', 'được'];
const EXPENSE_KEYWORDS = ['chi', 'mất', 'hết', 'tiêu', 'mua', 'đóng', 'thanh toán', 'trả'];

function extractAmount(text) {
  // Create fresh regex each call to avoid lastIndex bug
  const unitPattern = /(\d+[.,]?\d*)\s*(tr|triệu|m|k|nghìn|ngàn|trăm)\b/gi;
  const symbolPattern = /(\d+[.,]?\d*)\s*₫/g;
  const barePattern = /(\d{4,})/g;
  const shortPattern = /(\d+)\s*([kKmM])/g;
  const dotSepPattern = /(\d{1,3}(?:\.\d{3})+)/g;

  let amount = 0;
  let match;

  // Pattern 1: "50k", "2 triệu", "500 nghìn"
  while ((match = unitPattern.exec(text)) !== null) {
    const val = parseVietnameseNumberStr(match[1]);
    let multiplier = 1;
    const unit = (match[2] || '').toLowerCase();

    if (unit.startsWith('tr') || unit === 'triệu') multiplier = 1000000;
    else if (unit === 'm') multiplier = 1000000;
    else if (unit.startsWith('k') || unit.startsWith('nghìn') || unit.startsWith('ngàn')) multiplier = 1000;
    else if (unit === 'trăm') multiplier = 100;

    const raw = val * multiplier;
    if (raw > amount) amount = raw;
  }

  // Pattern 2: "50.000₫", "5000₫"
  while ((match = symbolPattern.exec(text)) !== null) {
    const val = parseVietnameseNumberStr(match[1]);
    if (val > amount) amount = val;
  }

  // Pattern 3: shorthand "50k" as single token (no space)
  while ((match = shortPattern.exec(text)) !== null) {
    const val = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    const multiplier = unit === 'm' ? 1000000 : 1000;
    const raw = val * multiplier;
    if (raw > amount) amount = raw;
  }

  // Pattern 4: Vietnamese dot-separated number "350.000", "50.000", "1.200.000"
  while ((match = dotSepPattern.exec(text)) !== null) {
    const val = parseInt(match[1].replace(/\./g, ''), 10);
    if (val > amount) amount = val;
  }

  // Pattern 5: bare number with 4+ digits (e.g. "50000")
  if (amount === 0) {
    while ((match = barePattern.exec(text)) !== null) {
      // Remove dots (Vietnamese thousand separator) then parse
      const val = parseInt(match[1].replace(/\./g, ''), 10);
      if (val > amount) amount = val;
    }
  }

  // Pattern 5: Vietnamese written numbers
  if (amount === 0) {
    const vietNum = parseVietnameseNumber(text);
    if (vietNum > 0) amount = vietNum;
  }

  return Math.round(amount);
}

/** Parse a Vietnamese number string: "350.000" → 350000, "50,5" → 50.5 */
function parseVietnameseNumberStr(str) {
  // Vietnamese: dot = thousand separator, comma = decimal separator
  // "350.000" → remove dots → "350000" → 350000
  // "50,5" → replace comma → "50.5" → 50.5
  const hasComma = str.includes(',');
  const hasDot = str.includes('.');
  if (hasComma) {
    // Has decimal: "50,5" or "350.000,5"
    const cleaned = str.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleaned);
  }
  if (hasDot) {
    // Could be "350.000" (thousand sep) or "50.5" (decimal)
    // If 3+ digits after dot, it's a thousand separator
    const parts = str.split('.');
    if (parts.length === 2 && parts[1].length <= 2) {
      // "50.5" → decimal
      return parseFloat(str);
    }
    // "350.000" → thousand separator
    return parseInt(str.replace(/\./g, ''), 10);
  }
  return parseFloat(str);
}

/**
 * Parse Vietnamese written-out numbers
 * "năm mươi nghìn" → 50000
 * "một triệu" → 1000000
 * "hai trăm" → 200
 * "năm chục" → 50
 */
function parseVietnameseNumber(text) {
  const lower = text.toLowerCase();

  const numMap = {
    'không': 0, 'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'năm': 5,
    'sáu': 6, 'bảy': 7, 'tám': 8, 'chín': 9, 'mười': 10,
    'trăm': 100, 'nghìn': 1000, 'ngàn': 1000, 'triệu': 1000000, 'tr': 1000000,
    'chục': 10, 'tá': 12, 'vạn': 10000,
  };

  // Common patterns
  // "một triệu" → 1,000,000
  const simplePattern = /(một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|tá)\s+(trăm|nghìn|ngàn|triệu|tr|chục|vạn)/gi;
  let match = simplePattern.exec(lower);
  if (match) {
    const digit = numMap[match[1]] || 0;
    const unit = numMap[match[2]] || 1;
    return digit * unit;
  }

  // "năm mươi nghìn" → 50 * 1000 = 50000
  const tensPattern = /(mười|hai mươi|ba mươi|bốn mươi|năm mươi|sáu mươi|bảy mươi|tám mươi|chín mươi)\s+(nghìn|ngàn|triệu|tr)/gi;
  match = tensPattern.exec(lower);
  if (match) {
    const tens = match[1];
    const unit = numMap[match[2]] || 1;
    const tensMap = { 'mười': 10, 'hai mươi': 20, 'ba mươi': 30, 'bốn mươi': 40, 'năm mươi': 50, 'sáu mươi': 60, 'bảy mươi': 70, 'tám mươi': 80, 'chín mươi': 90 };
    return (tensMap[tens] || 0) * unit;
  }

  // "năm chục" → 50
  const chucPattern = /(một|hai|ba|bốn|năm|sáu|bảy|tám|chín)\s+(chục)/gi;
  match = chucPattern.exec(lower);
  if (match) {
    const digit = numMap[match[1]] || 0;
    return digit * 10;
  }

  return 0;
}

function detectType(text) {
  const lower = text.toLowerCase();

  const incomeScore = INCOME_KEYWORDS.reduce((score, kw) => {
    return score + (lower.includes(kw) ? 1 : 0);
  }, 0);

  const expenseScore = EXPENSE_KEYWORDS.reduce((score, kw) => {
    return score + (lower.includes(kw) ? 1 : 0);
  }, 0);

  if (incomeScore > expenseScore) return 'income';
  return 'expense';
}

function detectCategory(text) {
  const lower = text.toLowerCase();
  let bestCategory = 'khac';
  let bestScore = 0;

  for (const [catId, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        // Longer keyword match = higher confidence
        score += kw.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = catId;
    }
  }

  return bestCategory;
}

function cleanNote(text, amount) {
  // Remove the amount portions
  let clean = text
    .replace(/(vừa|đã|vừa mới)\s+/gi, '')
    .replace(/(chi|thu|mất|mua)\s+/gi, '')
    .replace(/\b(\d+[.,]?\d*)\s*(tr|triệu|m|k|nghìn|ngàn|₫| trăm)?\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) clean = '(không có ghi chú)';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function parseTransaction(text) {
  if (!text || typeof text !== 'string') {
    return { amount: 0, type: 'expense', category: 'khac', note: '' };
  }

  const amount = extractAmount(text);
  const type = detectType(text);
  const category = detectCategory(text);
  const note = cleanNote(text, amount);
  const originalText = text;

  return { amount, type, category, note, originalText };
}
