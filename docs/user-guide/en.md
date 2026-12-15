# AllWallet user guide

Draft for AllWallet 0.5.22. All examples use fictional people, products, and amounts.

## 01. About AllWallet
Use AllWallet to record personal income and expenses, split group costs, and manage inventory. A settlement or purchase suggestion does not move money or place an order.

## 02. Install the app
Get the Android APK and its SHA-256 file from the official release. If Android reports a signing mismatch, create and verify a backup in the old app before proceeding. In a compatible browser, use the PWA install prompt to add the app to the home screen.

## 03. Sign in or create an account
Open Profile and choose an available sign-in option. If you receive a verification email, check the address and follow the link. Back up local records before moving to another device.

## 04. Dashboard and navigation
The dashboard shows the balance, income, expenses, and recent entries. Check the selected period. Use the navigation bar for Inventory, Groups, and Reports, or the center button for a new entry.

In the QA build, open Profile → Settings → Language and choose one of 20 languages. Amounts and names you entered stay the same. Help opens in the selected language. For voice commands and receipt scanning, choose Uzbek, Russian or English separately.

## 05. Personal wallet
Check that the personal wallet is active before adding a personal entry. Group and personal reports can show different records.

## 06. Cash and bank card accounts
Go to Profile → Accounts → Add. Give each account a name you will recognize later. When adding an entry, choose the account where the money actually arrived or left.

## 07. Income and expenses
In the new entry form, check the type, amount, date, and account before selecting Save. Starting at zero, income of UZS 5,000,000 and expenses of UZS 1,500,000 leave UZS 3,500,000.

## 08. Categories and currencies
Manage income and expense categories in Profile → Categories. Changing the currency label in Settings does not convert existing amounts. Keep currencies separate when reviewing reports.

Use the plus button beside the category field to add a category without closing the entry. A matching category can be reused.

## 09. Calculator
Enter an expression in a field that supports calculations and check the result. For example, 100,000 × 5 = 500,000. Verify the value is in the right field before saving.

Tap an amount, quantity or price field to open the numeric keypad. Use = to calculate and Done to insert the result. Save the entry separately.

## 10. Create a group
Open Groups, create a group, and give it a name. Check whether it is a cloud group if other people need access. Check the screen title before recording an expense.

## 11. Invite group members
Open the cloud group’s member list and use the available invitation action. Send the invitation to the intended person and verify that they appear in the list.

## 12. Member permissions
Check the group member list to see who owns the group. Ask the owner about any action your role cannot access.

## 13. Split group expenses
Add an entry in the group and select who paid and who shared the expense. Check that the shares add up to the total before saving.

## 14. Smart Debt and settlements
Check the payer, recipient, and currency on every recommendation. If Ali is owed UZS 60,000, Dilnoza is owed 40,000, Bek and Lola each owe 30,000, and Otabek owes 40,000, Bek and Lola can pay Ali and Otabek can pay Dilnoza. Confirm only after the payments actually happen.

In Group Cash, enter the amount actually paid. A partial payment leaves the balance outstanding. If you are offline, reopen the saved draft and retry it after reconnecting.

## 15. Personal and group inventory
Check the active profile when opening Inventory. Products with the same name can have separate stock balances in different inventories.

## 16. Create a product
In Inventory, open the add-product form and enter the name and unit. Search the list first to avoid a duplicate product.

## 17. Stock in and stock out
Select the product, quantity, price, and date. Receiving 100,000 thermal labels at UZS 5 each costs UZS 500,000. Selling 20,000 leaves 80,000 in stock if nothing is returned.

Two units at UZS 10,000 total UZS 20,000. Switching to a product priced at UZS 15,000 updates the suggested total and full payment to UZS 30,000. A manually entered price or partial payment is kept.

## 18. FIFO cost and profit
FIFO assigns the oldest available purchase costs to outgoing stock first. Partial sales allocate the rounded cost of each lot, and the final sale uses its remaining cost. Selling 20,000 of those labels at UZS 8 each gives 160,000 in revenue, 100,000 in cost, and 60,000 in gross profit. Account for relevant operating expenses when estimating net profit. A full stock reversal reduces net sales or purchases on the reversal date. The group cash ledger shows the amount actually refunded.

## 19. Product returns
Check the original stock movement, the return quantity, and the inventory. Afterwards, compare the stock and cost report with the original sale.

A full reversal cancels the stock and sales effect of the original movement. For cash, enter the amount actually refunded. A partial refund may leave a balance payable.

## 20. Barcode scanner
Frame the entire barcode in the Inventory scanner. Improve lighting if the code is unreadable, or search for the existing product. Preserve leading zeros.

## 21. Reports and charts
Select the reporting period, currency, and available inventory or category filters. Use the same filters when comparing the chart and the table.

## 22. Export CSV, XLSX, or PDF
Filter the report and choose a format. For reports above the 2,500-row PDF limit, use XLSX or CSV, or shorten the date range. Compare the exported totals with the report before sharing.

## 23. AI Smart Check
From a new group entry, open AI Smart Check. Take a photo or select a receipt from the gallery, crop out the background, and scan on the device. Compare the draft with the receipt and correct any missing or misread values.

Four people order dishes costing UZS 40,000, 30,000, 20,000, and 10,000 and split a shared UZS 20,000 dish. Their shares before the service fee are 45,000, 35,000, 25,000, and 15,000. A 10% fee without discounts comes to 12,000. Split it equally to add 3,000 each, or proportionally to add 4,500, 3,500, 2,500, and 1,500.

With a discount, check if the receipt applies the service fee before or after it. For the equal split without a discount, if the first two people paid 80,000 and 52,000, they should receive 32,000 and 14,000. The other two owe 28,000 and 18,000. Enter the actual payments, tick the review checkbox, then save.

The local scan starts when the image is ready. Verify item names, amounts and participants before saving.

## 24. AI Voice
Allow microphone access in the voice draft screen and describe the entry. Recognition availability depends on the device and language. Check the amount, account, and entry type before confirming. Separate group members with commas or “and”. If the payer is missing or the name is shared by several members, choose the correct payer from the list.

Use the microphone directly in an entry form. If the payer is unresolved, select the correct member before saving.

## 25. AI Finance Assistant
Open the analysis for the relevant period and currency. Compare the output with the report. If a result is unclear, review the filters and use the standard report.

## 26. AI Business
Check the inventory and period when reviewing sales, cost of goods, and operating expenses. Keep personal expenses separate. If the cache is incomplete, wait for synchronization.

## 27. Smart Budget
Set a monthly budget and limits by category. For a UZS 1,000,000 limit, 500,000, 800,000, and 1,000,000 represent the 50%, 80%, and 100% thresholds. An alert helps you review spending.

## 28. Savings goals
Enter a goal amount and a target date when available. Saving UZS 500,000 each month would reach UZS 3,000,000 in about six months from zero. Compare the estimate with actual savings.

## 29. Smart Purchase
Review the sales rate, current stock, minimum stock, and estimated demand over 7, 14, and 30 days. At 20 units per day, estimated demands are 140, 280, and 600 units. With 100 units on hand and 30 to keep in reserve, the seven-day planning estimate is 70 more. Decide whether to order yourself.

## 30. Recurring payment reminders
Choose a schedule and date. When due, snooze the reminder or confirm a payment you made. After an interruption, check the entry list before confirming again.

## 31. Notifications
Enable the notification types you want in Settings. If a notification fails to arrive, check the Android permission and the switch for that type.

## 32. Eight design themes

A new installation opens in dark Emerald Glass, which stays free. Preview all eight themes in Settings → Design themes. Neon Mint, Luxury Gold, Royal Blue, Amethyst Crystal, Titanium Silver, Pearl White, and Ocean Glass require a verified paid Premium or Business subscription. A locked theme offers Plans and subscription. A free trial does not unlock paid themes. If access ends, the display returns to Emerald Glass and keeps your previous selection. Renewed access restores it. Light, dark, automatic mode, and animation controls are free.

## 33. Free, Premium, and Business
Review your current plan under Settings → Plans and subscription. Pricing and purchases depend on availability and approved release details.

If the device clock moves significantly backwards or the cached subscription time is invalid, reconnect to the internet. Paid access returns after the server verifies the subscription again. Offline verification lasts up to seven days after the last server check.

## 34. PIN and biometrics
Manage the app lock in Settings. Set up a fingerprint or other supported biometric method in the phone’s settings first.

## 35. Offline use
Personal records remain available locally offline. Cloud groups may show cached data. Check for group updates once the connection returns.

## 36. Cross-device synchronization
Cloud groups require a working internet connection and account session. To move a personal wallet to another device, export a backup and restore it there.

## 37. Back up and restore
Use the data transfer option in Settings to export and store a backup safely. Before importing, back up your current records and read the restore confirmation.

## 38. Move from Birga Hamyon to AllWallet
Export a backup from the old app. If the signatures match, Android can update the existing app. When an import is needed, select the old backup in AllWallet. Compare the balance and entry counts afterwards.

## 39. Privacy and account deletion
Read the Privacy Policy to see what stays on the device and when the server is used. Back up any records you need and review the effect on group membership before using the account deletion request in Settings.

## 40. Frequently asked questions
**Why is the balance different?** Check the period, profile, account, and currency. **Why is the receipt total empty?** Crop out the background, scan again, and check the original. **Does a language change convert amounts?** Language changes how values are displayed. Conversion is a separate operation.

## 41. Troubleshooting
Check Android permissions if the camera fails, use an app that supports the exported file type, and check your connection and account when group data stops updating. If the issue repeats, note the version, screen, action, and error. Keep account details and backups private.
