// =====================================================
// PROFILE: o próprio usuário vê e altera os seus dados e a sua foto.
// Só mexe na linha de quem está na sessão (nunca recebe id da tela).
// Matrícula, usuário (login) e grupo só mudam em Configuração > Usuários.
// A foto (avatar) vem da tela já recortada e reduzida e fica na própria
// célula, como data URL (a célula aceita até 50.000 caracteres).
// =====================================================

const AVATAR_TAMANHO_MAX = 45000;
const AVATAR_FORMATO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+=*$/;

/** { linha (da planilha), dados } do usuário da sessão, ou null. */
function linhaMeuPerfil_() {
  const s = sessaoAtual_();
  if (!s) return null;
  const lista = ReadUsers();
  const idx = lista.findIndex(function (l) { return Number(l[userIdCol]) === s.id; });
  return idx === -1 ? null : { linha: idx + firstLineUsers, dados: lista[idx] };
}

function lerAvatar_(linha) {
  const aba = abaUsuarios_();
  if (aba.getMaxColumns() <= userAvatarCol) return '';   // coluna ainda não criada
  const v = String(aba.getRange(linha, userAvatarCol + 1).getValue() || '');
  return AVATAR_FORMATO.test(v) ? v : '';
}

/** Foto de quem está logado ('' = sem foto), para a barra de menu. */
function buscarMeuAvatar() {
  const u = linhaMeuPerfil_();
  return u ? lerAvatar_(u.linha) : '';
}

function buscarMeuPerfil() {
  try {
    const u = linhaMeuPerfil_();
    if (!u) return { sucesso: false, mensagem: 'Sua sessão terminou. Entre de novo.' };
    const txt = function (col) { return String(u.dados[col] === undefined || u.dados[col] === null ? '' : u.dados[col]).trim(); };
    return { sucesso: true, perfil: {
      matricula: txt(userMatriculaCol), usuario: txt(userUsuarioCol), nome: txt(userNomeCol), lotacao: txt(userLotacao),
      setor: txt(userSetorCol), email: txt(userEmailCol), telefone: txt(userTelefoneCol),
      grupoTexto: NOMES_GRUPOS[grupoUsuarioLinha_(u.dados)], avatar: lerAvatar_(u.linha)
    } };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Salva os dados de quem está logado. dados: { nome, lotacao, setor, email,
 * telefone, avatar }. avatar: undefined = não mexe; '' = remove a foto.
 */
function salvarMeuPerfil(dados) {
  try {
    const semAcesso = semPermissao_();
    if (semAcesso) return semAcesso;
    return executarComLock(function () {
      const u = linhaMeuPerfil_();
      if (!u) return { sucesso: false, mensagem: 'Sua sessão terminou. Entre de novo.' };
      const d0 = dados || {};
      const txt = function (v) { return String(v || '').trim(); };
      const nome = txt(d0.nome), lotacao = txt(d0.lotacao), setor = txt(d0.setor), telefone = txt(d0.telefone);
      const email = txt(d0.email).toLowerCase();
      if (!nome) return { sucesso: false, mensagem: 'Digite o nome.' };
      if (email && !emailValidoLogin_(email)) return { sucesso: false, mensagem: 'E-mail inválido.' };

      const pl = problemaLotacaoSetor_(lotacao, setor, { lotacao: u.dados[userLotacao], setor: u.dados[userSetorCol] });
      if (pl) return { sucesso: false, mensagem: pl };

      // O e-mail também serve para entrar e para o grupo (propriedade ADMINS):
      // não pode ser o de outra pessoa
      if (email && email !== txt(u.dados[userEmailCol]).toLowerCase()) {
        const meuId = Number(u.dados[userIdCol]);
        const deOutro = ReadUsers().some(function (l) {
          return Number(l[userIdCol]) !== meuId && !txt(l[userDtExclusaoCol]) &&
            (txt(l[userEmailCol]).toLowerCase() === email || txt(l[userUsuarioCol]).toLowerCase() === email);
        });
        const deAdmin = grupoUsuarioLinha_(u.dados) !== 'administrador' && listaAdminsPropriedade_().indexOf(email) !== -1;
        if (deOutro || deAdmin) return { sucesso: false, mensagem: 'Este e-mail já é de outro usuário.' };
      }

      const mudaAvatar = d0.avatar !== undefined && d0.avatar !== null;
      const avatar = String(d0.avatar || '');
      if (mudaAvatar && avatar && (avatar.length > AVATAR_TAMANHO_MAX || !AVATAR_FORMATO.test(avatar))) {
        return { sucesso: false, mensagem: 'Foto inválida ou grande demais.' };
      }

      const aba = abaUsuarios_();
      aba.getRange(u.linha, userNomeCol + 1, 1, 3).setValues([[nome, lotacao, setor]]);
      aba.getRange(u.linha, userEmailCol + 1, 1, 2).setValues([[email, telefone]]);
      if (mudaAvatar) {
        if (aba.getMaxColumns() <= userAvatarCol) aba.insertColumnsAfter(aba.getMaxColumns(), userAvatarCol + 1 - aba.getMaxColumns());
        aba.getRange(u.linha, userAvatarCol + 1).setValue(avatar);
      }
      return { sucesso: true, mensagem: 'Profile salvo com sucesso!' };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}
