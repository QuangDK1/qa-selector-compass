# QA Selector Compass 🎯

Chrome Extension giúp QA/Automation Engineer tạo selectors chính xác và ổn định cho Playwright, Cypress, XPath và CSS.

## ✨ Tính năng chính

### 🎨 Giao diện linh hoạt
- **Popup Mode**: Sử dụng extension popup để chọn elements nhanh
- **DevTools Panel**: Panel tích hợp trong Chrome DevTools
- **Persistent Panel**: Panel cố định trên trang web, có thể drag & resize

### 🔍 Selector thông minh
Tự động sinh ra 5 loại selector với độ ưu tiên semantic:
- **Playwright** - Recommended locator strategy (getByTestId, getByLabel, getByRole, getByText)
- **Cypress** - cy.get() với data-testid, aria-label, hoặc text
- **CSS Selector** - Full CSS path với nth-of-type
- **XPath (Short)** - Rút gọn dựa trên attributes (data-testid, aria-label, id, name)
- **XPath (Full)** - Full path từ root

### 🎯 Công cụ mạnh mẽ
- **Hover Tooltip**: Hiển thị XPath ngay khi hover lên element
- **Copy to Clipboard**: Copy nhanh selector với 1 click
- **Inline Panel**: Popup hiện selector ngay trên trang khi click
- **Fullscreen Mode**: Mở rộng panel toàn màn hình
- **Drag & Resize**: Di chuyển và thay đổi kích thước panel tùy ý

## 📦 Cài đặt

### 1. Build Extension

```bash
# Cài đặt dependencies
npm install

# Build extension
npm run build
```

### 2. Load vào Chrome

1. Mở Chrome và truy cập `chrome://extensions/`
2. Bật **Developer mode** (góc trên bên phải)
3. Click **Load unpacked**
4. Chọn thư mục `dist` trong project
5. Extension sẽ xuất hiện với icon la bàn màu tím 🧭

## 🚀 Hướng dẫn sử dụng

### Cách 1: Sử dụng Popup

1. Click vào icon extension trên toolbar
2. Tick vào checkbox **"Show persistent panel on page"** (tùy chọn)
3. Click nút **"Pick Element"**
4. Click vào bất kỳ element nào trên trang web
5. Selectors sẽ hiển thị trong popup hoặc persistent panel
6. Click **Copy** để copy selector vào clipboard

### Cách 2: Sử dụng DevTools Panel

1. Mở Chrome DevTools (F12)
2. Chọn tab **"QA Compass"**
3. Click nút **"Pick Element"**
4. Click vào element trên trang
5. Selectors hiển thị trong panel

### Cách 3: Sử dụng Persistent Panel

1. Mở popup extension
2. Tick checkbox **"Show persistent panel on page"**
3. Click **"Pick Element"**
4. Panel màu tím xuất hiện ở góc phải màn hình
5. Click nút **🎯 Pick** trong panel
6. Click vào các elements trên trang
   - Panel tự động cập nhật selectors sau mỗi lần click
   - Không cần bật Pick lại (auto-continue mode)
7. Click **⏹ Stop** để dừng chọn
8. Click **⛶** để toggle fullscreen/minimize
9. Drag header để di chuyển panel
10. Drag góc dưới-phải để resize panel

## 🎨 Các tính năng của Persistent Panel

### Header Controls
- **QA Selector Compass** - Title (drag để di chuyển)
- **🎯 Pick / ⏹ Stop** - Bật/tắt chế độ chọn element
- **⛶** - Toggle fullscreen/minimize
- **×** - Đóng panel

### Selector Cards
Mỗi selector hiển thị trong một card riêng với:
- Label màu sắc phân biệt
- Code block với syntax highlighting
- Copy button với feedback animation
- Hover effect để làm nổi bật

### Keyboard & Mouse
- **Hover**: Hiển thị tooltip với XPath
- **Click**: Chọn element và hiển thị selectors
- **Drag header**: Di chuyển panel
- **Drag resize handle**: Thay đổi kích thước

## 📋 Thuật toán tạo Selector

### Độ ưu tiên Semantic (cao → thấp)

1. **data-testid** - Attribute dành riêng cho testing
2. **aria-label** - Accessibility label
3. **role + text** - ARIA role với text content
4. **name** - Form element name
5. **placeholder** - Input placeholder
6. **text content** - Visible text
7. **href/src** - Link hoặc image source
8. **id** - Element ID (nếu stable)
9. **class** - CSS classes
10. **DOM structure** - Full path (fallback)

### Tối ưu cho Table Cells

Cells trong bảng sử dụng format ngắn gọn:
```xpath
//*[@id="tableId"]//tr[rowIndex]/td[columnIndex]
```

## 🛠️ Công nghệ sử dụng

- **React 18** - UI components
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Chrome Extension Manifest V3** - Extension API
- **Lucide Icons** - Icon library

## 📁 Cấu trúc project

```
qa-selector-compass/
├── src/
│   ├── App.tsx                    # DevTools panel
│   ├── popup.tsx                  # Extension popup
│   ├── background.ts              # Service worker
│   ├── content_script.ts          # Injected script
│   ├── devtools_init.ts           # DevTools initialization
│   ├── components/
│   │   └── SelectorCard.tsx       # Selector display component
│   └── utils/
│       └── selectorGenerator.ts   # Selector generation logic
├── public/
│   ├── manifest.json              # Extension manifest
│   ├── devtools.html              # DevTools page
│   └── icon*.png                  # Extension icons
└── dist/                          # Build output (git ignored)
```

## 🎯 Use Cases

### 1. Viết Playwright Tests
```typescript
// Copy Playwright selector từ extension
await page.locator('input[name="username"]').fill('admin');
await page.getByRole('button', { name: 'Login' }).click();
```

### 2. Viết Cypress Tests
```javascript
// Copy Cypress selector từ extension
cy.get('[data-testid="login-button"]').click();
cy.contains('button', 'Submit').click();
```

### 3. Debug Selectors
- Kiểm tra selector có stable không
- So sánh nhiều cách selector khác nhau
- Chọn selector tối ưu nhất

## 💡 Tips & Best Practices

1. **Ưu tiên data-testid**: Thêm `data-testid` vào code để có selector stable nhất
2. **Tránh CSS classes**: Classes thường thay đổi khi refactor UI
3. **Sử dụng ARIA attributes**: aria-label, role giúp selector semantic
4. **Kiểm tra uniqueness**: Đảm bảo selector chỉ match 1 element
5. **Persistent Panel**: Dùng cho workflow chọn nhiều elements liên tục

## 🐛 Troubleshooting

### Extension không load
- Kiểm tra Developer mode đã bật chưa
- Chạy lại `npm run build`
- Reload extension trong chrome://extensions

### Pick mode không hoạt động
- Refresh trang web
- Kiểm tra console có lỗi không (F12)
- Thử inject lại content script

### Copy không work
- Kiểm tra permissions trong manifest.json
- Một số sites block clipboard API
- Thử copy thủ công (select text + Ctrl+C)

## 📝 Changelog

### v1.0.0 (Current)
- ✅ Popup interface
- ✅ DevTools panel
- ✅ Persistent panel with drag & resize
- ✅ Fullscreen mode
- ✅ 5 selector types (Playwright, Cypress, CSS, XPath Short, XPath Full)
- ✅ Smart semantic selector generation
- ✅ Hover tooltip
- ✅ Copy to clipboard
- ✅ Auto-continue inspection mode

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## 📄 License

MIT License - feel free to use this in your projects!

## 👨‍💻 Author

Built with ❤️ for QA Engineers and Automation Testers

---

**Happy Testing! 🎯✨**