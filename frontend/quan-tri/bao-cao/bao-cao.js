/**
 * Màn hình quản trị: reports.
 */
async function renderAdminReports(ps, os, us, pending, qr) {
    return renderTemplate('bao-cao', [
        adDashboard(true)
    ]);
}
