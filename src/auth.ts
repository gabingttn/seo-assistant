import type { Request, Response, NextFunction } from 'express';

export const requirePassword = (req: Request, res: Response, next: NextFunction) => {
    // le navigateur envoie : "Basic " + "user:motdepasse" encodé en base64
    const encoded = req.headers.authorization?.split(' ')[1] ?? '';
    const decoded = Buffer.from(encoded, 'base64').toString();
    const password = decoded.slice(decoded.indexOf(':') + 1);

    if (password !== process.env.APP_PASSWORD || !process.env.APP_PASSWORD) {
        res.set('WWW-Authenticate', 'Basic'); // fait apparaître la fenêtre de connexion
        return res.status(401).json({ error: 'Authentication required' });
    }

    next();
};