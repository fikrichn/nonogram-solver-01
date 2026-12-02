# Nonogram Solver — make.fun bounty

[![Competition](https://make.fun/badge/nonogram-solver-01-run-20261202.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202)
[![Rank](https://make.fun/badge/nonogram-solver-01-run-20261202/fikrichn/nonogram-solver-01/rank.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202/leaderboard)
[![Reward](https://make.fun/badge/nonogram-solver-01-run-20261202/fikrichn/nonogram-solver-01/reward.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202)

Solver nonogram satu file untuk bounty "Build the best nonogram solver, 2 December 2026". Mesinnya adalah line solver exact dengan DP pre/suf yang menghitung semua placement yang masih konsisten dengan sel yang sudah diketahui, lalu propagasi baris dan kolom secara bergantian sampai mencapai fixpoint. Sel yang belum ditentukan dipecahkan lewat search backtracking yang bercabang di sel paling seimbang — dipilih dari hitungan placement per-sel — sehingga pohon pencarian tetap kecil dan penyelesaian ditemukan dengan cepat.

Semua kerja dihitung lewat budget deterministik berbasis unit kerja, bukan jam dinding, sehingga dua run dengan input yang sama menghasilkan keluaran yang byte-identik. Solver membaca puzzle dari stdin dalam format teks sederhana dan menuliskan grid solusinya ke stdout, tanpa dependensi eksternal apa pun.

Di practice set kit, solver ini mengalahkan house baseline line-guess 1.0.0: propagasi exact plus branching yang terarah menyelesaikan puzzle yang membuat baseline terjebak menebak, dengan waktu yang tetap terkendali berkat budget kerja yang deterministik.
