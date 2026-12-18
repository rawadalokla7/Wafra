# وفرة · Wafra

**A bilingual personal finance tracker built for Arabic and English.** Follow money across wallets, understand a month of spending and plan savings. All entries are manual. The application cannot access a bank or move funds.

[Explore the demo](https://rawadalokla7.github.io/Wafra/dashboard/) · [Open a local ledger](https://rawadalokla7.github.io/Wafra/dashboard/?mode=local) · [Watch the 19-second walkthrough](docs/media/wafra.mp4) · [Engineering notes](docs/case-study.md)

![Arabic overview with an emerald wallet illustration, monthly net and spending breakdown](docs/media/dashboard.png)

## Try a complete flow

1. Open the sample dashboard. Choose **مصروف** or **Expense**, record a coffee and inspect the receipt.
2. Select Food in the breakdown to open its entries. Change the date range, search in Arabic or English and export the results as CSV or print to PDF.
3. Switch wallets. An internal move records two linked entries and leaves income and expenses unchanged. For different currencies, enter the actual amount received.
4. Compare three, six or twelve months. In Plans, set a spending limit and log a savings allocation.
5. Switch to English or Arabic and change the theme. Both preferences survive reloading.

<div dir="rtl">

## جرّب وفرة

جرّب لوحة العرض أولاً. اختر «افتح سجلي على الجهاز» لبدء سجل مستقل. يمكنك تغيير الاسم والعملة الافتراضية من الإعدادات، وإضافة محافظ، وتصدير نسخة احتياطية واستعادتها. بيانات التجربة تخص جلسة التبويب. السجل المحلي غير مشفّر، ومسح بيانات الموقع قد يزيله نهائياً. لا تدخل معلومات بطاقات أو أسراراً، واستخدم جهازاً خاصاً.

</div>

## Scope and privacy

| Mode | Persistence | Intended use |
| --- | --- | --- |
| Demo | Session storage in this tab | Rolling fictional examples, resettable from Settings |
| Local | Browser local storage | Personal tracking on a trusted device with manual JSON backups |
| Cloud | Disabled by default | Optional separate Supabase project, pending hosted verification |

Browser storage belongs to the whole origin. The public GitHub Pages demo shares an origin with other projects. For sensitive records, deploy to a dedicated trusted origin. Local data and downloaded backups are unencrypted. No background uploads or automatic migration between modes. The optional [Frankfurter](https://frankfurter.dev/) rates panel fetches public currency symbols only. Rates are informational.

The helper uses local rules and ledger calculations. Monthly forecasts extrapolate observed daily spending. Recurrences are generated on opening or saving the ledger. The [n8n workflow](automation/wafra-demo.json) works with demo totals only and does not send messages.

## Run locally

Use Node.js 22.16+ within the 22.x line and npm.

```sh
npm ci
npm run dev
```

No keys are required for local or demo use. For production verification, run the following in order. The browser suite uses a locally installed Chrome or Chromium. Set the CHROME_PATH environment variable for a custom location.

```sh
npm run lint
npm test
npm run test:db
npm run build
npm run test:browser
```

The build accepts a VITE_BASE_PATH such as /Wafra/ and generates static entry points for deep links. See [hosting and cloud activation](docs/activation.md) for staging checks.

## Implementation

- React 19, strict TypeScript, Vite, Tailwind and custom SVG artwork with locally bundled Cairo and Inter fonts.
- [Integer money and recurrence logic](src/lib/book.ts), [storage and conflict handling](src/lib/storage.ts), [accessible dialogs](src/components/Editor.tsx) and [browser checks](scripts/smoke.mjs).
- [PostgreSQL policies](supabase/migrations/202612180001_finance_books.sql) exercised with PGlite and simulated identities.
- [English dark mode](docs/media/dark.png) · [Mobile](docs/media/mobile.png) · [Spending trends](docs/media/insights.png) · [Savings](docs/media/goals.png).

Independent project by [Rawad Khaled Alokla](https://github.com/rawadalokla7). [License](LICENSE)
