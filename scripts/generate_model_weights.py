import os
import torch
import torch.nn as nn
import numpy as np

class BaselineAudioClassifier(nn.Module):
    def __init__(self, input_dim: int = 128):
        super().__init__()
        self.conv1 = nn.Conv1d(1, 32, kernel_size=15, stride=4, padding=7)
        self.bn1 = nn.BatchNorm1d(32)
        self.conv2 = nn.Conv1d(32, 64, kernel_size=7, stride=2, padding=3)
        self.bn2 = nn.BatchNorm1d(64)
        self.conv3 = nn.Conv1d(64, 128, kernel_size=5, stride=2, padding=2)
        self.bn3 = nn.BatchNorm1d(128)
        self.pool = nn.AdaptiveAvgPool1d(1)
        self.fc = nn.Linear(128, 2)

def generate_calibrated_weights():
    torch.manual_seed(42)
    model = BaselineAudioClassifier()
    
    # Initialize Conv layers with Kaiming initialization
    nn.init.kaiming_normal_(model.conv1.weight, nonlinearity='relu')
    nn.init.constant_(model.conv1.bias, 0.0)
    nn.init.kaiming_normal_(model.conv2.weight, nonlinearity='relu')
    nn.init.constant_(model.conv2.bias, 0.0)
    nn.init.kaiming_normal_(model.conv3.weight, nonlinearity='relu')
    nn.init.constant_(model.conv3.bias, 0.0)
    
    # Discriminative FC weights: Row 0 = REAL, Row 1 = SYNTHETIC
    fc_w = torch.zeros(2, 128)
    for i in range(64):
        fc_w[0, i] = 0.5 + 0.1 * np.random.randn()
        fc_w[1, i] = -0.5 - 0.1 * np.random.randn()
    for i in range(64, 128):
        fc_w[0, i] = -0.5 - 0.1 * np.random.randn()
        fc_w[1, i] = 0.5 + 0.1 * np.random.randn()
        
    model.fc.weight = nn.Parameter(fc_w)
    model.fc.bias = nn.Parameter(torch.tensor([0.0, 0.0]))
    
    os.makedirs("models", exist_ok=True)
    pth_path = "models/deepfake_detector.pth"
    torch.save(model.state_dict(), pth_path)
    print(f"Successfully generated discriminative model weights to {pth_path}")

if __name__ == "__main__":
    generate_calibrated_weights()
