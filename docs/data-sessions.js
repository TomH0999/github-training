/* Parcours en sessions d'environ 1 h.
   Élément : [type, argument, minutes, libellé optionnel]
   Types : methode, lesson, lab, sim, cards, quiz (d1..d7 | mixte | erreurs), pieges, review, exam (n° d'examen blanc), task */
window.SESSIONS = [
 { t: 'Démarrage : comment Git pense', f: 'd1', items: [['methode', '', 5, 'Lire la page Méthode'], ['lesson', 'l1-1', 12], ['cards', '', 10, 'Apprendre tes premières flashcards'], ['lesson', 'l1-2', 12], ['sim', 'm1', 6], ['sim', 'm2', 6], ['quiz', 'd1', 10]] },
 { t: 'GitHub, le GitHub Flow et les fusions', f: 'd1', items: [['cards', '', 10], ['lesson', 'l1-3', 10], ['lesson', 'l1-4', 10], ['lesson', 'l1-5', 8], ['sim', 'm3', 8], ['quiz', 'd1', 10]] },
 { t: 'Git pour de vrai sur ton poste', f: 'd1', items: [['cards', '', 10], ['lab', 'lab04', 25], ['sim', 'm4', 10], ['quiz', 'mixte', 10]] },
 { t: 'Conflits et push refusés', f: 'd1', items: [['cards', '', 10], ['lab', 'lab06', 25], ['sim', 'm5', 8], ['lab', 'lab01', 15]] },
 { t: 'Les dépôts GitHub', f: 'd2', items: [['cards', '', 10], ['lesson', 'l2-1', 10], ['lesson', 'l2-2', 10], ['lesson', 'l2-3', 8], ['lab', 'lab10', 10], ['quiz', 'mixte', 10]] },
 { t: 'Naviguer et réparer', f: 'd2', items: [['cards', '', 10], ['lab', 'lab15', 15], ['sim', 'm6', 8], ['sim', 'm7', 8], ['sim', 'm8', 8], ['quiz', 'd2', 10]] },
 { t: 'Issues et pull requests', f: 'd3', items: [['cards', '', 10], ['lesson', 'l3-1', 12], ['lesson', 'l3-2', 14], ['lab', 'lab02', 15], ['quiz', 'mixte', 10]] },
 { t: 'Le cycle PR complet et les Discussions', f: 'd3', items: [['cards', '', 10], ['lab', 'lab05', 20], ['lesson', 'l3-3', 10], ['lab', 'lab12', 15], ['pieges', '', 5]] },
 { t: 'Modèles, milestones et consolidation', f: 'd3', items: [['cards', '', 10], ['lab', 'lab07', 20], ['lab', 'lab03', 10], ['quiz', 'd3', 10], ['quiz', 'erreurs', 10]] },
 { t: 'GitHub Actions', f: 'd4', items: [['cards', '', 10], ['lesson', 'l4-1', 14], ['lab', 'lab09', 25], ['quiz', 'd4', 10]] },
 { t: 'Codespaces, Copilot et DevOps', f: 'd4', items: [['cards', '', 10], ['lesson', 'l4-2', 10], ['lesson', 'l4-3', 10], ['lab', 'lab13', 15], ['quiz', 'mixte', 10]] },
 { t: 'Gérer un projet avec GitHub', f: 'd5', items: [['cards', '', 10], ['lesson', 'l5-1', 12], ['lab', 'lab11', 20], ['quiz', 'd5', 10], ['quiz', 'erreurs', 8]] },
 { t: 'Accès, rôles et protections', f: 'd6', items: [['cards', '', 10], ['lesson', 'l6-1', 12], ['lesson', 'l6-2', 12], ['lab', 'lab08', 20], ['quiz', 'd6', 10]] },
 { t: 'Sécurité du code', f: 'd6', items: [['cards', '', 10], ['lesson', 'l6-3', 12], ['lab', 'lab14', 20], ['quiz', 'd6', 10], ['pieges', '', 5]] },
 { t: 'Communauté et open source', f: 'd7', items: [['cards', '', 10], ['lesson', 'l7-1', 10], ['lab', 'lab16', 15], ['quiz', 'd7', 10], ['quiz', 'erreurs', 10]] },
 { t: 'Révision entrelacée', f: '', items: [['cards', '', 10], ['quiz', 'mixte', 10], ['quiz', 'mixte', 10], ['quiz', 'erreurs', 15], ['pieges', '', 10]] },
 { t: 'Examen blanc n°1', f: '', long: true, items: [['cards', '', 10, 'Flashcards dues (échauffement)'], ['exam', '1', 100]] },
 { t: 'Correction et points faibles', f: '', items: [['review', '', 20, 'Relire la correction de l\'examen blanc et noter 5 notions ratées'], ['cards', '', 10], ['quiz', 'faible', 15, 'QCM sur ton domaine le plus faible'], ['quiz', 'erreurs', 15]] },
 { t: 'Examen blanc n°2', f: '', long: true, wait: 2, items: [['cards', '', 10, 'Flashcards dues (échauffement)'], ['exam', '2', 100]] },
 { t: 'Dernière ligne droite', f: '', items: [['cards', '', 10], ['pieges', '', 10], ['quiz', 'erreurs', 15], ['quiz', 'mixte', 15], ['task', '', 10, 'Réserver ta date d\'examen et relire le guide officiel GH-900']] }
];
