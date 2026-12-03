import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const sizes = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]
const root = 'http://127.0.0.1:4173/portfolio/'
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}
try {
  for (const viewport of sizes) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
    try {
      await page.goto(root + '#/', { waitUntil: 'domcontentloaded' })
      assert((await page.locator('meta[name="viewport"]').getAttribute('content')).includes('viewport-fit=cover'),
        'The portfolio should honor device safe-area insets')

      await page.locator('.hero-intro').waitFor()
      // Regression: reduced-motion visits do not start hidden hero transitions,
      // and the contact CTA remains a HashRouter link to the contact section.
      const heroMotion = await page.locator('.hero-intro').evaluate(el => ({
        opacity: Number(getComputedStyle(el).opacity),
        activeAnimations: el.getAnimations().filter(animation => animation.playState === 'running').length,
      }))
      assert(heroMotion.opacity === 1 && heroMotion.activeAnimations === 0,
        'Reduced-motion hero text must be immediately readable without an active reveal animation')
      const contactHref = await page.locator('.hero-actions .text-link').getAttribute('href')
      assert(contactHref?.includes('#/contact'),
        'Hero contact action must use HashRouter navigation to the contact section')
      if (viewport.width > 760) {
        await page.locator('.nav-links').hover()
        const navAnimation = await page.locator('.nav-links > a').first().evaluate(
          element => getComputedStyle(element).animationName
        )
        assert(navAnimation === 'none', 'Navigation hover animations must be interruptible')
      }
      assert(await page.locator('.cursor-brush-trail').count() === 0, 'Cursor trail mounted')
      assert(await page.locator('.hero-car canvas').count() === 1, 'Original car missing')
      for (const route of ['about', 'research', 'services', 'contact']) {
        const homeSection = route === 'about' || route === 'services'
        await page.goto(root + (homeSection ? '#/' : '#/#') + route)
        await page.waitForURL(root + (homeSection ? '#/#' : '#/') + route)
        await page.locator('main h1').waitFor()
        assert(await page.locator('.nav-links [aria-current="page"]').innerText() ===
          (homeSection ? 'Home' : route[0].toUpperCase() + route.slice(1)), 'Active navigation mismatch')
        if (route === 'about') assert(await page.locator('.coffee-art svg').count() === 1, 'Coffee art missing')
        if (route === 'services') {
          assert(await page.locator('.service-tile').count() === 8, 'Service listing incomplete')
          assert(await page.locator('.service-compact-grid').evaluate(el =>
            getComputedStyle(el).gridTemplateColumns.split(' ').length === 1), 'Services must form a single list')
        }
      }
      await page.locator('#contact .email-card').click()
      await page.locator('[role="dialog"][data-email-dialog]').waitFor({ state: 'visible' })
      assert(await page.getByRole('button', { name: 'Copy email address' }).isVisible(), 'Copy email choice missing')
      assert(await page.getByRole('button', { name: 'Open email app' }).isVisible(), 'Open app email choice missing')
      await page.keyboard.press('Escape')
      await page.locator('[role="dialog"][data-email-dialog]').waitFor({ state: 'hidden' })

      await page.locator('.footer-mail').click()
      await page.locator('[role="dialog"][data-email-dialog]').waitFor({ state: 'visible' })
      await page.keyboard.press('Escape')

      await page.goto(root + '#/projects', { waitUntil: 'domcontentloaded' })
      await page.locator('.projects-page > .project-grid--listing .project-card').first().waitFor({ state: 'visible' })
      const mainCount = await page.locator('.projects-page > .project-grid--listing .project-card').count()
      const wipCount = await page.locator('.projects-wip-card').count()
      assert(mainCount === 3, 'Expected three core projects, saw ' + mainCount)

      assert(wipCount === 1, 'Expected one B2B Work in Progress project, saw ' + wipCount)
      const rows = page.locator('.projects-page > .project-grid--listing .project-card')
      for (let i = 0; i < mainCount; i++) {
        const image = await rows.nth(i).locator('.project-image-wrap').boundingBox()
        const copy = await rows.nth(i).locator('.project-card-body').boundingBox()
        assert(viewport.width <= 760 ? image.y + image.height <= copy.y + 1 :
          (i % 2 === 0 ? image.x < copy.x : image.x > copy.x), 'Incorrect editorial project order')
        assert(await rows.nth(i).locator('.project-source-button').count() === (i === 1 ? 1 : 0),
          'Unexpected source link')
      }
      assert(await page.locator('#demos .project-card').count() === 2, 'Demo listings missing')
      await page.locator('.project-grid--listing .project-consult-button').click()
      await page.locator('[role="dialog"][data-email-dialog]').waitFor({ state: 'visible' })
      await page.keyboard.press('Escape')
      const text = await page.locator('.projects-wip-card').innerText()
      assert(text.includes('Steel Trading Quotes'), 'B2B prototype not listed in Work in Progress')
      // Filtering stays accessible without animation for reduced-motion visitors.
      assert(await page.getByRole('button', { name: 'All', exact: true }).getAttribute('aria-pressed') === 'true',
        'Project filter should communicate the selected category')
      await page.getByRole('button', { name: 'Work in progress', exact: true }).click()
      assert(await page.locator('.projects-page > .project-grid--listing .project-card').count() === 0, 'WIP filter still shows core projects')
      assert(await page.locator('.projects-wip-card').count() === 1, 'WIP filter hides the B2B project')
      await page.getByRole('button', { name: 'All', exact: true }).click()
      assert(await page.locator('.projects-page > .project-grid--listing .project-card').count() === 3, 'All filter missing core projects')

      await page.goto(root + '#/projects/ERP-Software-Demo', { waitUntil: 'domcontentloaded' })
      await page.locator('.erp-custom-banner').waitFor({ state: 'visible' })
      assert(await page.locator('.detail-capability').count() === 4, 'ERP capabilities missing')
      const erpActions = await page.locator('.detail-bottom-actions > *').evaluateAll(actions =>
        actions.map(action => ({
          width: action.getBoundingClientRect().width,
          height: action.getBoundingClientRect().height,
          top: action.getBoundingClientRect().top,
          left: action.getBoundingClientRect().left,
        }))
      )
      assert(erpActions.length === 2, 'ERP details need two consistently placed actions')
      assert(erpActions.every(item => Math.abs(item.height - 50) < 2),
        'ERP details buttons should be 50px high')
      if (viewport.width > 530) {
        assert(Math.abs(erpActions[0].width - erpActions[1].width) < 2 &&
          Math.abs(erpActions[0].top - erpActions[1].top) < 2,
          'ERP detail buttons should align in equally sized columns')
      } else {
        assert(Math.abs(erpActions[0].width - erpActions[1].width) < 2 &&
          erpActions[1].top > erpActions[0].top,
          'ERP detail buttons should be equal width and stacked on narrow screens')
      }

      assert((await page.locator('.erp-custom-banner h2').innerText()).includes('built to your specifications'),
        'ERP customization promise not highlighted')
      assert(await page.locator('.detail-back').isVisible(), 'Back to all projects link missing')
      await page.locator('.erp-custom-cta').click()
      await page.locator('[role="dialog"][data-email-dialog]').waitFor({ state: 'visible' })
      await page.keyboard.press('Escape')

      await page.goto(root + '#/privacy', { waitUntil: 'domcontentloaded' })
      await page.getByRole('heading', { name: 'Privacy notice.' }).waitFor({ state: 'visible' })
      assert(await page.getByText('GitHub Pages, which hosts this website', { exact: false }).count() === 1,
        'Privacy notice must explain the hosting provider')
      await page.goto(root + '#/admin', { waitUntil: 'domcontentloaded' })
      await page.locator('.hero .hero-content h1').waitFor({ state: 'visible' })
      assert(await page.locator('.admin-shell').count() === 0,
        'Unprotected admin scaffold must not be publicly accessible')

      await page.goto(root + '#/projects/Steel-Quotes', { waitUntil: 'domcontentloaded' })
      await page.locator('h1.page-heading').waitFor({ state: 'visible' })
      assert(await page.locator('.detail-gallery-item').count() === 3, 'B2B prototype screenshot walkthrough missing')
      assert(await page.locator('.detail-bottom-actions > *').count() === 2,
        'The B2B case study should have the same two bottom action positions')
      const b2bSizes = await page.locator('.detail-bottom-actions > *').evaluateAll(actions =>
        actions.map(action => action.getBoundingClientRect().height)
      )
      assert(b2bSizes.every(height => Math.abs(height - 50) < 2),
        'B2B detail action heights should match the ERP')

      console.log('PASS:', viewport.width+'x'+viewport.height,
        'original car and coffee, 8 services, 3 main projects, 1 WIP, email modal and ERP customization')
    } finally {
      await page.close()
    }
  }

  // Coarse-pointer mobile: verify the smallest filter control is at least 48x48.
  const touchPage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    await touchPage.goto(root + '#/projects', { waitUntil: 'domcontentloaded' })
    const allFilter = touchPage.getByRole('button', { name: 'All', exact: true })
    await allFilter.waitFor({ state: 'visible' })
    const bounds = await allFilter.boundingBox()
    assert(bounds.width >= 48 && bounds.height >= 48,
      'Coarse-pointer project filter should meet the 48x48 touch-target minimum')
    console.log('PASS: mobile coarse-pointer control has a 48x48 or larger target')
  } finally {
    await touchPage.close()
  }

  // UX 1: simulate a slow screenshot to verify the skeleton is delayed
  // and occupies the image's final dimensions without layout movement.
  const slowPage = await browser.newPage({ viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce' })
  try {
    // Hold the requested image until the 300ms skeleton is visible.
    // A fixed 750ms request delay is racy on slow CI/SwiftShader machines:
    // WebGL model preparation can block the browser main thread.
    let releaseImage
    const imageGate = new Promise(resolve => { releaseImage = resolve })
    let imageIntercepted = false
    await slowPage.route('**/models/formula-car.glb', route => route.abort())
    await slowPage.route('**/images/screenshots/aj-overseas.png', async route => {
      imageIntercepted = true
      await imageGate
      await route.continue()
    })
    await slowPage.goto(root + '#/projects', { waitUntil: 'domcontentloaded' })
    const preview = slowPage.locator('.project-image-wrap').first()
    await preview.scrollIntoViewIfNeeded()
    const before = await preview.boundingBox()
    try {
      await preview.locator('.progressive-image-skeleton').waitFor({ state: 'visible', timeout: 6000 })
    } finally {
      releaseImage()
    }
    assert(imageIntercepted, 'Screenshot throttling route did not intercept the expected asset')
    await slowPage.waitForFunction(() => {
      const image = document.querySelector('.project-image-wrap .progressive-image')
      return Boolean(image?.complete && image.naturalWidth > 0)
    }, null, { timeout: 8000 })
    await preview.locator('.progressive-image-skeleton').waitFor({ state: 'hidden', timeout: 3000 })
    const after = await preview.boundingBox()
    assert(Math.abs(before.height - after.height) < 2 &&
      Math.abs(before.width - after.width) < 2, 'Image loading must not move surrounding layout')
    console.log('PASS: delayed screenshot skeleton reserves real image dimensions')
  } finally {
    await slowPage.close()
  }

} finally {
  await browser.close()
}
console.log('All new portfolio experience checks passed.')
