import { Router, Request, Response } from 'express';
import { BusinessSettings } from '../models/index.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    let settings = await BusinessSettings.findOne();
    if (!settings) {
      settings = await BusinessSettings.create({
        storeName: 'BloomCraft Studio',
        instagramHandle: '@bloomcraftstudio_',
        locationCity: 'Jhansi',
        locationState: 'Uttar Pradesh',
        contactPhone: '+919140693061',
        contactEmail: 'bloomcraftstudiojhansi@gmail.com',
        flatShippingRatePaise: 7900,
        freeShippingAbovePaise: 99900,
        isCodEnabled: true,
      });
    }

    return res.json({
      success: true,
      data: {
        businessName: settings.businessName,
        supportEmail: settings.supportEmail || 'bloomcraftstudiojhansi@gmail.com',
        supportPhone: settings.supportPhone,
        instagramUrl: settings.instagramUrl,
        whatsappUrl: settings.whatsappUrl,
        upiId: settings.upiId || 'munmunsoni05-1@okaxis',
        upiPayeeName: settings.upiPayeeName || 'Munmun Soni',
        flatShippingRatePaise: settings.flatShippingRatePaise,
        freeShippingAbovePaise: settings.freeShippingAbovePaise,
        isCodEnabled: false,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: error.message } });
  }
});

export default router;

