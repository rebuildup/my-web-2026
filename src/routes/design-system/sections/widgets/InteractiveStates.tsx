import { css } from '../../../../../styled-system/css';
import { Button } from '../../../../editorial/primitives/controls/Button.tsx';
import { TextLink } from '../../../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack } from '../../../../editorial/primitives/layout/Flow.tsx';
import { bodySansMdReset } from '../../../../editorial/primitives/type/shared-styles.ts';

export function InteractiveStates() {
	return (
		<Stack gap="4">
			<p className={css(bodySansMdReset)}>次のリンクは見本ではなく、実際のページに移動します。</p>
			<Cluster gap="3">
				<Button as="a" variant="primary" href="/contact">
					用件別の連絡先
				</Button>
				<Button as="a" variant="secondary" frame="subtle" size="sm" href="/activity">
					活動記録を見る
				</Button>
			</Cluster>
			<p className={css(bodySansMdReset)}>
				<TextLink href="/stack">このサイトの技術構成</TextLink>
				では、実装に使った設定ファイルを確認できます。
			</p>
		</Stack>
	);
}
