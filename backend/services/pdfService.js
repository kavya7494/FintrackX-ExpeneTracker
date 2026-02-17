const PDFDocument = require('pdfkit');
const { formatCurrency } = require('../utils/helpers');

const generateFinancialReport = (reportData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        bufferPages: true,
        info: {
          Title: 'FinTrack X - Financial Report',
          Author: 'FinTrack X',
          Subject: 'Monthly Financial Report',
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const colors = {
        primary: '#0B1426',
        accent: '#10B981',
        cyan: '#06B6D4',
        gold: '#F59E0B',
        text: '#1F2937',
        lightText: '#64748B',
        bgLight: '#F8FAFC',
        red: '#EF4444',
      };

      doc.rect(0, 0, doc.page.width, 120).fill(colors.primary);
      doc.fontSize(28).fill('#FFFFFF').text('FinTrack', 50, 35, { continued: true });
      doc.fill(colors.accent).text(' X');
      doc.fontSize(12).fill('#94A3B8').text('Personal Finance Analytics Report', 50, 70);
      doc.fontSize(10).fill('#64748B').text(`Generated: ${new Date().toLocaleDateString('en-IN', {
        year: 'numeric', month: 'long', day: 'numeric',
      })}`, 50, 90);

      if (reportData.userName) {
        doc.fontSize(10).fill('#94A3B8').text(`Prepared for: ${reportData.userName}`, 350, 70);
      }
      if (reportData.period) {
        doc.fontSize(10).fill('#94A3B8').text(`Period: ${reportData.period}`, 350, 85);
      }

      let y = 150;

      doc.fontSize(16).fill(colors.text).text('Financial Summary', 50, y);
      y += 30;

      const boxWidth = 155;
      const boxHeight = 70;
      const boxes = [
        { label: 'Total Income', value: formatCurrency(reportData.totalIncome || 0), color: colors.accent },
        { label: 'Total Expense', value: formatCurrency(reportData.totalExpense || 0), color: colors.red },
        { label: 'Net Savings', value: formatCurrency(reportData.savings || 0), color: colors.cyan },
      ];

      boxes.forEach((box, i) => {
        const x = 50 + i * (boxWidth + 15);
        doc.roundedRect(x, y, boxWidth, boxHeight, 8).fill(colors.bgLight);
        doc.fontSize(10).fill(colors.lightText).text(box.label, x + 15, y + 12);
        doc.fontSize(18).fill(box.color).text(box.value, x + 15, y + 32, { width: boxWidth - 30 });
      });

      y += boxHeight + 30;

      if (reportData.categoryBreakdown && reportData.categoryBreakdown.length > 0) {
        doc.fontSize(16).fill(colors.text).text('Category Breakdown', 50, y);
        y += 25;

        doc.rect(50, y, 500, 25).fill(colors.primary);
        doc.fontSize(10).fill('#FFFFFF');
        doc.text('Category', 60, y + 7);
        doc.text('Amount', 280, y + 7);
        doc.text('Transactions', 380, y + 7);
        doc.text('% of Total', 470, y + 7);
        y += 25;

        const totalExpense = reportData.totalExpense || 1;

        reportData.categoryBreakdown.forEach((cat, i) => {
          if (y > 700) {
            doc.addPage();
            y = 50;
          }

          const bgColor = i % 2 === 0 ? '#FFFFFF' : colors.bgLight;
          doc.rect(50, y, 500, 22).fill(bgColor);

          const percentage = ((cat.total / totalExpense) * 100).toFixed(1);

          doc.fontSize(9).fill(colors.text);
          doc.text(cat._id || cat.category, 60, y + 6, { width: 200 });
          doc.text(formatCurrency(cat.total), 280, y + 6);
          doc.text(String(cat.count), 395, y + 6);
          doc.text(`${percentage}%`, 475, y + 6);

          y += 22;
        });

        y += 20;
      }

      if (reportData.insights && reportData.insights.length > 0) {
        if (y > 600) {
          doc.addPage();
          y = 50;
        }

        doc.fontSize(16).fill(colors.text).text('AI Financial Insights', 50, y);
        y += 25;

        reportData.insights.forEach((insight) => {
          if (y > 720) {
            doc.addPage();
            y = 50;
          }

          doc.roundedRect(50, y, 500, 30, 4).fill('#F0FDFA');
          doc.rect(50, y, 3, 30).fill(colors.cyan);
          doc.fontSize(9).fill(colors.text).text(insight, 62, y + 9, { width: 480 });
          y += 35;
        });

        y += 15;
      }

      if (reportData.walletSummary && reportData.walletSummary.length > 0) {
        if (y > 600) {
          doc.addPage();
          y = 50;
        }

        doc.fontSize(16).fill(colors.text).text('Wallet Overview', 50, y);
        y += 25;

        reportData.walletSummary.forEach((wallet) => {
          if (y > 720) {
            doc.addPage();
            y = 50;
          }

          doc.roundedRect(50, y, 500, 25, 4).fill(colors.bgLight);
          doc.fontSize(9).fill(colors.text).text(wallet.name, 60, y + 7, { width: 160 });
          doc.text(wallet.type.replace('_', ' ').toUpperCase(), 230, y + 7);
          doc.fill(colors.accent).text(formatCurrency(wallet.balance), 380, y + 7);
          y += 30;
        });
      }

      const pageCount = doc.bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).fill(colors.lightText)
          .text(
            `FinTrack X | Page ${i + 1} of ${pageCount} | Confidential`,
            50,
            doc.page.height - 30,
            { align: 'center', width: doc.page.width - 100 }
          );
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generateFinancialReport };
