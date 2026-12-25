import icon from 'astro-icon'
import mdx from '@astrojs/mdx';
import removeOriginalImages from './src/hooks/removeOriginalImages';

export function teuriaIntegrations() {
    return [
        icon(), mdx(),
        removeOriginalImages()
    ]
}
