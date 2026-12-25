# Field validation worksheet

Status — proposed. No buyer interviews have been conducted as part of this repository.

## Invitation

Hello, we are two PICT students testing an industrial procurement prototype. Could we spend 15 minutes watching how you would compare three fictional material offers? We would like to understand where the tool might make an incorrect assumption. We do not need supplier identities, confidential prices or actual reports.

## Interview

1. Ask the participant to describe their last material rejection and how it was handled.
2. Give them the three offers below. Ask which offer they would choose, what else they would need and who authorizes the order. Do not reveal the app result first.
3. Let them inspect the same case in LotBridge. Record differences in the decision and any point where the tool presents more certainty than the evidence warrants.
4. Show the rescue candidates. Ask which approvals, freight details and process checks would be needed before a second buyer could use this stock.
5. Ask which existing tool handles this today, how much time it takes, and whether a trial would be worth the operational change.

| Lot | Tonnes | INR per tonne | Fixed freight | Nominal | Upper |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 6 | 12000 | 3000 | 2% | 2% |
| B | 4 | 9000 | 3000 | 6% | 8% |
| C | 4 | 14000 | 2000 | 5% | 5% |

Target 10 t, cap 4%, whole parcels, handling ₹300/t. A retest costs ₹2,000 and takes one day. Assume the property is mass-additive for this exercise only.

## Record keeping

Use validation.csv with anonymous IDs and permission to quote. Keep completed records privately outside the public repository. Have a qualified reviewer evaluate feasibility. Flag any false acceptance before discussing speed or savings. Count observations, not hypothetical endorsements.
