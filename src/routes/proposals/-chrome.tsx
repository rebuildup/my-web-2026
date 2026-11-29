import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { PublicNav } from '../../editorial/nav';
import { Badge } from '../../editorial/primitives/Badge';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack } from '../../editorial/primitives/Flow';
import { TextLink } from '../../editorial/primitives/TextLink';
import { PROPOSAL_CONCEPT, PROPOSAL_LABEL, PROPOSAL_SLUGS, type ProposalSlug } from './-data';

/**
 * Issue #1364 — chrome shared by every `/proposals/*` evaluation
 * surface. The banner is deliberately loud: these pages are
 * prototypes for owner selection, NOT shipped composition, and a
 * visitor (or a screenshot) must never mistake them for the real
 * `/` or `/portfolio`.
 */
export function ProposalChrome({
	proposal,
	surface,
	children,
}: {
	proposal: ProposalSlug;
	/** `home` renders `/proposals/<slug>`; `portfolio` renders `/proposals/<slug>/portfolio`. */
	surface: 'home' | 'portfolio';
	children: ReactNode;
}) {
	return (
		<>
			<PublicNav />
			<div
				className={css({
					borderBottomWidth: '1px',
					borderBottomStyle: 'solid',
					borderBottomColor: 'border.subtle',
					bg: 'bg.subtle',
				})}
			>
				<Container>
					<Stack
						gap="2"
						className={css({
							paddingBlock: '3',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.04em',
						})}
					>
						<Cluster gap="3">
							<Badge tone="accent">PROPOSAL</Badge>
							<strong className={css({ fontWeight: '700' })}>{PROPOSAL_LABEL[proposal]}</strong>
							<span className={css({ color: 'text.muted' })}>{PROPOSAL_CONCEPT[proposal]}</span>
						</Cluster>
						<Cluster as="nav" aria-label="Proposal switcher" gap="4">
							{PROPOSAL_SLUGS.map((slug) => (
								<TextLink
									key={slug}
									variant="inline"
									href={surface === 'home' ? `/proposals/${slug}` : `/proposals/${slug}/portfolio`}
									aria-current={slug === proposal ? 'page' : undefined}
								>
									{PROPOSAL_LABEL[slug]}
								</TextLink>
							))}
							<TextLink variant="inline" href={surface === 'home' ? '/' : '/portfolio'}>
								shipped {surface === 'home' ? '/ ' : '/portfolio'}
							</TextLink>
						</Cluster>
					</Stack>
				</Container>
			</div>
			{children}
			<div
				className={css({
					borderTopWidth: '1px',
					borderTopStyle: 'solid',
					borderTopColor: 'border.subtle',
					bg: 'bg.subtle',
				})}
			>
				<Container>
					<p
						className={css({
							paddingBlock: '6',
							margin: '0',
							fontFamily: 'mono',
							fontSize: 'xs',
							color: 'text.muted',
						})}
					>
						Issue #1364 evaluation surface — real production data, prototype composition. Not
						indexed, not linked from navigation, pending owner selection.
					</p>
				</Container>
			</div>
		</>
	);
}
