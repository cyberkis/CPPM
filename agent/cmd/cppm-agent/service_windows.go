//go:build windows

package main

import (
	"fmt"
	"log"
	"os/exec"
	"path/filepath"
	"os"

	"github.com/cppm/agent/internal/config"
)

const serviceName = "CPPMAgent"
const serviceDisplay = "cPPM On-Premises Agent"
const serviceDesc = "Monitors Symantec DLP policies and pushes changes to the cPPM cloud platform."

func installService(cfg *config.Config) error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	exeAbs, _ := filepath.Abs(exe)
	configAbs, _ := filepath.Abs(*flagConfig)

	binPath := fmt.Sprintf(`"%s" --daemon --config "%s"`, exeAbs, configAbs)

	cmds := [][]string{
		{"sc", "create", serviceName,
			"binPath=", binPath,
			"DisplayName=", serviceDisplay,
			"start=", "auto"},
		{"sc", "description", serviceName, serviceDesc},
		{"sc", "start", serviceName},
	}

	for _, c := range cmds {
		out, err := exec.Command(c[0], c[1:]...).CombinedOutput()
		if err != nil {
			return fmt.Errorf("%v failed: %s", c, out)
		}
	}
	log.Printf("✅ Windows service '%s' installed and started.", serviceName)
	log.Printf("   Manage via: Services console or 'sc' command")
	return nil
}

func uninstallService() error {
	exec.Command("sc", "stop", serviceName).Run()
	exec.Command("sc", "delete", serviceName).Run()
	log.Printf("✅ Windows service '%s' removed.", serviceName)
	return nil
}
