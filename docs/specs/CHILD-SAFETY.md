# Segurança infantil, privacidade e ameaças
Princípio: benefício da criança, minimização e participação do responsável. Projeto familiar, sem avaliação jurídica conclusiva; se houver expansão a terceiros, revisar legislação aplicável (incluindo LGPD e regras de proteção de crianças) e direitos antes de publicar. Nenhuma telemetria, publicidade, compra, chat, links externos, geolocalização, microfone ou câmera no MVP. Não usar nome real, aniversário, foto, escola ou voz nos testes, prompts, logs ou assets. Alias local opcional; adulto configura. Não enviar progresso ao host. Proibir trackers/fontes remotas/CDNs de terceiros em gameplay. Logs técnicos do host podem existir; revisar retenção/acesso antes de implantação.

| Risco | Mitigação | Teste |
|---|---|---|
| Criança entra em configurações | PIN, atraso após 5 erros, expiração, confirmação dupla | T-SEC01 navegação direta, PIN errado, expiração |
| Dados removidos pelo OS | backup adulto, aviso, recuperação sem sobrescrever | T-DATA03 / T-OFF03 |
| Backup malicioso | parse JSON estrito, tamanho, versão, hash, limites, escape; sem eval | T-SEC02 arquivos inválidos e strings maliciosas |
| PII ou terceiros recebem dados | inspeção de rede, sem coleta, fixtures | T-SEC03 tráfego e inspeção bundle |
| Exposição de conteúdo inadequado | catálogo fechado e revisado; sem texto livre/LLM | T-CONT01 revisão humana |
| Uso excessivo/ansiedade | pausa, sessão finita, gata não sofre por ausência, sem penalidades | T-GAME03 ausência e saída |
| Direitos autorais | asset provenance, revisão prévia, alternativa original | T-ART01 inventário e licença |
| Acesso físico ao iPad | PIN é apenas barreira UX; não armazenar dados sensíveis | revisão do threat model |

Adulto pode exportar, apagar e rever configurações; exclusão local não apaga backups externos. PIN esquecido: fluxo de recuperação apenas com backup válido ou reset explícito, alertando que apagar perde progresso; não oferecer bypass silencioso. Caso futuramente usar microfone, cloud ou IA: novo CR, revisão de necessidade e riscos, autorização adulta, política de retenção e exclusão, controle de conteúdo, avaliação de acurácia de fala infantil e fallback; não coletar por padrão. Deploy não autorizado; caso hospedado, nenhum asset não licenciado em URL pública, acesso familiar aprovado, CSP, HTTPS, dependências auditadas. Sem claims de conformidade legal até revisão.
