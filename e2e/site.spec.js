import { expect, test } from '@playwright/test';

const skillTabs = [
	'php',
	'cpp',
	'nodejs',
	'java',
	'rust',
	'web',
	'jetbrains',
	'microsoft',
	'google',
	'linux',
	'database',
	'more'
];
const projectTabs = ['jinya', 'bambushain', 'lovingreaper', 'other', 'websites', 'servers'];
const employerTabs = ['hdi', 'hyplus', 'ferchau', 'eevolution', 'computacenter', 'arvato', 'mentana'];

const imageRouteGroups = [
	['skill pages', ['/skills', ...skillTabs.map((tab) => `/skills/${tab}`)]],
	['project pages', ['/project', ...projectTabs.map((tab) => `/project/${tab}`)]],
	['employer pages', ['/employers', ...employerTabs.map((tab) => `/employers/${tab}`)]],
	['informational pages', ['/about', '/imprint', '/data-protection', '/legal']]
];

const viewportCases = [
	{ name: 'large desktop', width: 1920, height: 1080 },
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'small desktop', width: 1024, height: 768 },
	{ name: 'tablet portrait', width: 768, height: 1024 },
	{ name: 'phone', width: 390, height: 844 },
	{ name: 'small phone', width: 375, height: 667 }
];

test('the home page redirects to the skills page', async ({ page }) => {
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	await expect(page).toHaveURL(/\/skills\/?$/, { timeout: 15_000 });
	await expect(page.locator('nav[aria-label="Fähigkeiten"]')).toBeVisible();
});

test('desktop primary navigation opens every main section', async ({ page }) => {
	await page.setViewportSize({ width: 1920, height: 1080 });
	await page.goto('/skills');
	await page.waitForLoadState('networkidle');

	for (const [label, path] of [
		['Fähigkeiten', '/skills'],
		['Private Projekte', '/project'],
		['Bisherige Arbeitgeber', '/employers'],
		['Über mich', '/about']
	]) {
		await page.getByRole('navigation', { name: 'Hauptmenü' }).getByRole('link', { name: label }).click();
		await expect(page).toHaveURL(new RegExp(`${path}$`));
	}
});

for (const [section, basePath, navName, tabs] of [
	['skill', '/skills', 'Fähigkeiten', skillTabs],
	['project', '/project', 'Private Projekte', projectTabs],
	['employer', '/employers', 'Bisherige Arbeitgeber', employerTabs]
]) {
	test(`all ${section} tabs navigate to their matching pages`, async ({ page }) => {
		await page.goto(basePath);
		const navigation = page.locator(`nav[aria-label="${navName}"]`);

		for (const tab of tabs) {
			const path = `${basePath}/${tab}`;
			const link = navigation.locator(`a[href$="${path}"]`);
			await link.click();
			await expect(page).toHaveURL(new RegExp(`${path}$`));
			await expect(page.locator('main')).toBeVisible();
		}
	});
}

for (const [section, routes] of imageRouteGroups) {
	test(`all images load on ${section}`, async ({ page }) => {
		for (const path of routes) {
			await page.goto(path);
			const brokenImages = await page
				.locator('img')
				.evaluateAll((images) =>
					images
						.filter((image) => !image.complete || image.naturalWidth === 0 || image.naturalHeight === 0)
						.map((image) => image.currentSrc || image.src)
				);

			expect(brokenImages, `Broken images on ${path}`).toEqual([]);
		}
	});
}

test('desktop and mobile contact icons are visible and contain rendered paths', async ({ page }) => {
	await page.setViewportSize({ width: 1920, height: 1080 });
	await page.goto('/skills');
	await page.waitForLoadState('networkidle');
	const desktopIcons = page.locator('.icon-bar svg');
	await expect(desktopIcons).toHaveCount(3);

	for (const icon of await desktopIcons.all()) {
		await expect(icon).toBeVisible();
		await expect
			.poll(() =>
				icon.evaluate((svg) =>
					[...svg.querySelectorAll('path')].some((path) => {
						const bounds = path.getBBox();
						return bounds.width > 0 && bounds.height > 0;
					})
				)
			)
			.toBe(true);
	}

	await page.setViewportSize({ width: 390, height: 844 });
	await page.getByRole('button', { name: 'Toggle menu' }).click();
	await expect(page.locator('.hamburger-menu')).toBeVisible();
	const mobileIcons = page.locator('.hamburger-icon-bar svg');
	await expect(mobileIcons).toHaveCount(3);

	for (const icon of await mobileIcons.all()) {
		await expect(icon).toBeVisible();
		await expect
			.poll(() =>
				icon.evaluate((svg) =>
					[...svg.querySelectorAll('path')].some((path) => {
						const bounds = path.getBBox();
						return bounds.width > 0 && bounds.height > 0;
					})
				)
			)
			.toBe(true);
	}
});

test('mobile menu navigates to main and legal pages', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/skills');
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: 'Toggle menu' }).click();
	await expect(page.locator('.hamburger-menu')).toBeVisible();
	await page.locator('.hamburger-links').getByRole('link', { name: 'Private Projekte' }).click();
	await expect(page).toHaveURL(/\/project\/?$/);

	for (const [label, path] of [
		['Impressum', '/imprint'],
		['Datenschutz', '/data-protection'],
		['Rechtliches', '/legal']
	]) {
		await page.goto('/skills');
		await page.waitForLoadState('networkidle');
		await page.getByRole('button', { name: 'Toggle menu' }).click();
		await page.locator('.hamburger-bottom').getByRole('link', { name: label }).click();
		await expect(page).toHaveURL(new RegExp(`${path}$`));
	}
});

test('desktop footer links open the legal pages', async ({ page }) => {
	await page.setViewportSize({ width: 1920, height: 1080 });
	await page.goto('/skills');

	for (const [label, path] of [
		['Impressum', '/imprint'],
		['Datenschutz', '/data-protection'],
		['Rechtliches', '/legal']
	]) {
		await page.getByRole('contentinfo').getByRole('link', { name: label }).click();
		await expect(page).toHaveURL(new RegExp(`${path}$`));
		await page.goto('/skills');
	}
});

for (const viewport of viewportCases) {
	test(`responsive layout at ${viewport.name} (${viewport.width}x${viewport.height})`, async ({ page }) => {
		await page.setViewportSize({ width: viewport.width, height: viewport.height });

		for (const path of ['/skills', '/project', '/employers', '/about', '/imprint', '/data-protection', '/legal']) {
			await page.goto(path);
			const dimensions = await page.evaluate(() => ({
				clientWidth: document.documentElement.clientWidth,
				scrollWidth: document.documentElement.scrollWidth
			}));
			const overflowingElements =
				dimensions.scrollWidth > dimensions.clientWidth
					? await page.evaluate(() =>
							[...document.querySelectorAll('body *')]
								.map((element) => {
									const bounds = element.getBoundingClientRect();
									return {
										tag: element.tagName,
										className: element.className,
										left: Math.round(bounds.left),
										right: Math.round(bounds.right),
										width: Math.round(bounds.width),
										scrollWidth: element.scrollWidth
									};
								})
								.filter((element) => element.right > document.documentElement.clientWidth)
								.slice(0, 15)
						)
					: [];

			expect(
				dimensions.scrollWidth,
				`Horizontal overflow on ${path}: ${JSON.stringify(overflowingElements)}`
			).toBeLessThanOrEqual(dimensions.clientWidth);

			const menuToggle = page.getByRole('button', { name: 'Toggle menu' });
			if (viewport.width < 1600) {
				await expect(menuToggle).toBeVisible();
			} else {
				await expect(menuToggle).toBeHidden();
				await expect(
					page.getByRole('navigation', { name: 'Hauptmenü' }).getByRole('link', { name: 'Fähigkeiten' })
				).toBeVisible();
			}
		}
	});
}
